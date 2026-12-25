import { patientSummarySchema, type PatientSummary } from "@meditrack/shared";
import { AI_MODEL, anthropic } from "./client";
import { PATIENT_SUMMARY_SYSTEM } from "./prompts/patient-summary";

export interface PatientBundle {
  patient: { name: string; age: number | null; bloodGroup: string; allergies: string[] };
  familyHistory: { condition: string; relation: string }[];
  chronicConditions: { name: string; since?: string; controlled?: boolean }[];
  pastIllnesses: { name: string; year?: string; outcome?: string }[];
  currentMedications: { name: string; dose: string; frequency: string; prescribedBy: string }[];
  recentLabResults: { test: string; value: string; date: string; flag: string }[];
  reasonForVisit: string;
  todayISO: string;
}

const VALID_SOURCE_FIELDS = new Set([
  "allergies",
  "familyHistory",
  "chronicConditions",
  "pastIllnesses",
  "currentMedications",
  "recentLabResults",
  "reasonForVisit",
]);

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON object in model output");
  return JSON.parse(body.slice(start, end + 1));
}

/** AI touchpoint #2 — structured patient data → clinical brief + red flags. */
export async function aiPatientSummary(bundle: PatientBundle): Promise<PatientSummary> {
  const res = await anthropic.messages.create({
    model: AI_MODEL,
    max_tokens: 4000,
    system: PATIENT_SUMMARY_SYSTEM,
    output_config: { effort: "high" },
    messages: [{ role: "user", content: JSON.stringify(bundle, null, 2) }],
  });

  const textBlock = res.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") throw new Error("summary: model returned no text");

  const parsed = patientSummarySchema.parse(extractJson(textBlock.text));

  // Drop any red flag that doesn't cite a real input field (anti-hallucination guard).
  parsed.redFlags = parsed.redFlags.filter((rf) => VALID_SOURCE_FIELDS.has(rf.sourceField));
  return parsed;
}
