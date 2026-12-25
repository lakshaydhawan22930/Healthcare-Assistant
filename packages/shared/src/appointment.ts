import { z } from "zod";

export const triageRequestSchema = z.object({
  text: z.string().min(5).max(1200),
});
export type TriageRequest = z.infer<typeof triageRequestSchema>;

export const bookAppointmentSchema = z.object({
  doctorId: z.coerce.number().int(),
  slotStart: z.string(), // ISO
  slotEnd: z.string(), // ISO
  symptomText: z.string().min(5).max(1200),
  suggestedSpecialties: z.array(z.string()).default([]),
});
export type BookAppointmentInput = z.infer<typeof bookAppointmentSchema>;

export const prescriptionItemSchema = z.object({
  drug: z.string().min(1),
  dose: z.string().min(1),
  frequency: z.string().min(1),
  durationDays: z.number().int().positive().optional(),
  notes: z.string().optional(),
});

export const createPrescriptionSchema = z.object({
  appointmentId: z.coerce.number().int(),
  diagnosisNotes: z.string().default(""),
  items: z.array(prescriptionItemSchema).default([]),
  fileUrl: z.string().url().optional(),
});
export type CreatePrescriptionInput = z.infer<typeof createPrescriptionSchema>;

export const doctorSearchQuerySchema = z.object({
  specialties: z.array(z.string()).optional(),
  city: z.string().optional(),
  area: z.string().optional(),
});
