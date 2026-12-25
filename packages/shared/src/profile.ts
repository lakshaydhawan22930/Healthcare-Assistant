import { z } from "zod";
import { BloodGroup, MedicalRecordType } from "./enums";

export const familyHistoryItem = z.object({
  condition: z.string().min(2),
  relation: z.string().min(2), // father, mother, sibling, grandparent...
});

export const chronicConditionItem = z.object({
  name: z.string().min(2),
  since: z.string().optional(), // year or ISO date
  controlled: z.boolean().optional(),
});

export const patientProfileSchema = z.object({
  age: z.number().int().min(0).max(120).nullable().optional(),
  bloodGroup: BloodGroup.optional(),
  allergies: z.array(z.string()).default([]),
  familyHistory: z.array(familyHistoryItem).default([]),
  chronicConditions: z.array(chronicConditionItem).default([]),
});
export type PatientProfileInput = z.infer<typeof patientProfileSchema>;

export const medicalRecordSchema = z.object({
  type: MedicalRecordType,
  title: z.string().min(2),
  details: z.record(z.any()).default({}),
  recordDate: z.string(), // ISO date
  fileUrl: z.string().optional(), // absolute URL (S3) or local "/files/..." path
});
export type MedicalRecordInput = z.infer<typeof medicalRecordSchema>;

export const medicationSchema = z.object({
  name: z.string().min(2),
  dosage: z.string().min(1),
  frequency: z.string().min(1), // OD, BD, TDS, "1-0-1"...
  startDate: z.string(),
  endDate: z.string().optional(),
  isActive: z.boolean().default(true),
  prescribedByDoctorId: z.coerce.number().int().optional(),
});
export type MedicationInput = z.infer<typeof medicationSchema>;

export const updateMedicationSchema = z
  .object({
    name: z.string().min(2).optional(),
    dosage: z.string().min(1).optional(),
    frequency: z.string().min(1).optional(),
    endDate: z.string().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: "No fields to update" });
export type UpdateMedicationInput = z.infer<typeof updateMedicationSchema>;
