import { z } from "zod";
import { Urgency } from "./enums";

/**
 * These schemas are the contract for every Claude call in the AI layer.
 * They are used both to validate model output and (converted to JSON Schema)
 * as `output_config.format` on the request.
 */

// ---- #1 Symptom -> specialty triage ----
export const triageResultSchema = z.object({
  cleanedComplaint: z.string(),
  specialties: z
    .array(
      z.object({
        name: z.string(),
        reason: z.string(),
        confidence: z.number().min(0).max(1),
      })
    )
    .min(1),
  urgency: Urgency,
  disclaimer: z.string(),
});
export type TriageResult = z.infer<typeof triageResultSchema>;

// ---- #2 Patient Summary Document ----
export const redFlagSchema = z.object({
  severity: z.enum(["critical", "high", "moderate"]),
  item: z.string(),
  detail: z.string(),
  sourceField: z.string(), // must map to a key in the input bundle
});

export const patientSummarySchema = z.object({
  snapshot: z.object({
    name: z.string(),
    age: z.union([z.number(), z.string()]),
    bloodGroup: z.string(),
    knownAllergies: z.array(z.string()),
  }),
  familyHistory: z.array(z.string()),
  chronicConditions: z.array(z.string()),
  pastIllnesses: z.array(z.string()),
  currentMedications: z.array(
    z.object({
      name: z.string(),
      dose: z.string(),
      frequency: z.string(),
      prescribedBy: z.string(),
    })
  ),
  recentLabResults: z.array(
    z.object({ test: z.string(), value: z.string(), date: z.string(), flag: z.string() })
  ),
  reasonForVisit: z.string(),
  redFlags: z.array(redFlagSchema),
  markdown: z.string(), // printable 1-2 page brief
});
export type PatientSummary = z.infer<typeof patientSummarySchema>;

// ---- #3 Prescription photo -> structured meds ----
export const rxExtractionSchema = z.object({
  items: z.array(
    z.object({
      drug: z.string(),
      dose: z.string(),
      frequency: z.string(),
      durationDays: z.number().nullable(),
      confidence: z.number().min(0).max(1),
    })
  ),
  diagnosisNotes: z.string(),
  unreadableSections: z.array(z.string()),
});
export type RxExtraction = z.infer<typeof rxExtractionSchema>;

// ---- #4 Drug interaction explanation ----
export const interactionExplanationSchema = z.object({
  summaryEn: z.string(),
  summaryHi: z.string(),
  advice: z.string(),
});
export type InteractionExplanation = z.infer<typeof interactionExplanationSchema>;

// ---- #5 Diagnosis notes cleanup ----
export const notesCleanupSchema = z.object({
  diagnosis: z.string(),
  plan: z.string(),
  followUp: z.string(),
  vaultTitle: z.string(),
});
export type NotesCleanup = z.infer<typeof notesCleanupSchema>;
