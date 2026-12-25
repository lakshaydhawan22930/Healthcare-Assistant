import { triageResultSchema, type TriageResult } from "@meditrack/shared";
import { AI_MODEL, anthropic } from "./client";
import { TRIAGE_SYSTEM } from "./prompts/triage";

/** Pull the first JSON object out of a model response (tolerates stray prose / code fences). */
function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON object in model output");
  return JSON.parse(body.slice(start, end + 1));
}

/**
 * AI touchpoint #1 — symptom text → ranked specialties + urgency.
 * Throws on any failure; triage.service then falls back to the keyword map.
 */
export async function aiTriage(
  symptomText: string,
  availableSpecialties: string[]
): Promise<TriageResult> {
  const res = await anthropic.messages.create({
    model: AI_MODEL,
    max_tokens: 1200,
    system: TRIAGE_SYSTEM,
    output_config: { effort: "low" },
    messages: [
      {
        role: "user",
        content:
          `AVAILABLE SPECIALTIES (choose only from these): ${JSON.stringify(availableSpecialties)}\n\n` +
          `PATIENT SAYS:\n${symptomText}\n\n` +
          `Respond with ONLY a JSON object — no prose, no markdown fences — matching exactly:\n` +
          `{"cleanedComplaint": string, "specialties": [{"name": string, "reason": string, "confidence": number 0..1}], "urgency": "routine" | "soon" | "urgent", "disclaimer": string}`,
      },
    ],
  });

  const textBlock = res.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("triage: model returned no text");
  }

  const parsed = triageResultSchema.parse(extractJson(textBlock.text));

  const allowed = new Set(availableSpecialties.map((s) => s.toLowerCase()));
  const filtered = parsed.specialties.filter((s) => allowed.has(s.name.toLowerCase()));
  return {
    ...parsed,
    specialties: filtered.length ? filtered : parsed.specialties.slice(0, 1),
  };
}
