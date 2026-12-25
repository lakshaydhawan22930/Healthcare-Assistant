import type { TriageResult } from "@meditrack/shared";
import { prisma } from "../db";
import { aiEnabled } from "../ai/client";
import { aiTriage } from "../ai/triage.ai";

const DISCLAIMER =
  "This is guidance to help you pick a doctor, not a medical diagnosis. If your symptoms are severe or getting worse, seek emergency care immediately.";

/** Specialties we actually have verified doctors for. */
async function availableSpecialties(): Promise<string[]> {
  const rows = await prisma.doctor.findMany({
    where: { verified: true },
    distinct: ["specialty"],
    select: { specialty: true },
  });
  return rows.map((r) => r.specialty);
}

/** Emergency phrases that should never come back as "routine" in the fallback path. */
const RED_FLAGS: { re: RegExp; urgency: "soon" | "urgent" }[] = [
  { re: /\bchest\b.*\b(pain|tight|tightness|pressure|heavy|heaviness|discomfort)\b|\b(pain|tight|tightness|pressure)\b.*\bchest\b/i, urgency: "urgent" },
  { re: /shortness of breath|short of breath|breathless|can'?t breathe|cannot breathe|difficulty breathing|gasping for air/i, urgency: "urgent" },
  { re: /face droop|slurred speech|arm (feels )?weak|one side.*(numb|weak)|sudden.*(numbness|weakness)|\bstroke\b/i, urgency: "urgent" },
  { re: /heavy bleeding|bleeding (a lot|heavily)|won'?t stop bleeding|blood (won'?t|not) stop/i, urgency: "urgent" },
  { re: /faint(ed|ing)?|passed out|unconscious|black(ed)? out|collaps(e|ed)/i, urgency: "urgent" },
  { re: /worst headache|sudden severe headache|thunderclap headache/i, urgency: "urgent" },
  { re: /coughing (up )?blood|vomiting blood|severe abdominal pain|high fever/i, urgency: "soon" },
];

function fallbackUrgency(text: string): "routine" | "soon" | "urgent" {
  let level: "routine" | "soon" | "urgent" = "routine";
  for (const { re, urgency } of RED_FLAGS) {
    if (re.test(text)) {
      if (urgency === "urgent") return "urgent";
      level = "soon";
    }
  }
  return level;
}

/** Keyword fallback using the SpecialtyMap seed table (order-independent word match). */
async function keywordTriage(text: string, specialties: string[]): Promise<TriageResult> {
  const lc = text.toLowerCase();
  const map = await prisma.specialtyMap.findMany();
  const have = new Set(specialties);

  const hits = new Map<string, number>();
  for (const { keyword, specialty } of map) {
    if (!have.has(specialty)) continue;
    const words = keyword.toLowerCase().split(/\s+/).filter(Boolean);
    const matched =
      words.length === 1
        ? lc.includes(words[0])
        : words.every((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(lc));
    if (matched) hits.set(specialty, (hits.get(specialty) ?? 0) + 1);
  }

  let ranked = [...hits.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, n]) => ({
      name,
      reason: `Your description mentions symptoms often handled by a ${name}.`,
      confidence: Math.min(0.4 + n * 0.15, 0.85),
    }));

  if (ranked.length === 0) {
    const fallback = specialties.includes("General Physician")
      ? "General Physician"
      : specialties[0];
    if (fallback) {
      ranked = [
        { name: fallback, reason: "A general consultation is a good starting point.", confidence: 0.4 },
      ];
    }
  }

  const urgency = fallbackUrgency(lc);
  const disclaimer =
    urgency === "urgent"
      ? "Your description mentions symptoms that can be serious. Do not wait for an appointment — go to the nearest emergency room or call emergency services now. " +
        DISCLAIMER
      : DISCLAIMER;

  return {
    cleanedComplaint: text.trim().replace(/\s+/g, " ").slice(0, 200),
    specialties: ranked,
    urgency,
    disclaimer,
  };
}

export async function triage(text: string): Promise<TriageResult & { source: "ai" | "keyword" }> {
  const specialties = await availableSpecialties();

  if (aiEnabled) {
    try {
      const result = await aiTriage(text, specialties);
      return { ...result, source: "ai" };
    } catch (err) {
      console.warn("AI triage failed, using keyword fallback:", (err as Error).message);
    }
  }

  const result = await keywordTriage(text, specialties);
  return { ...result, source: "keyword" };
}
