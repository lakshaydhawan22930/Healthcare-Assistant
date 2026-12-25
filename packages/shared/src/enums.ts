import { z } from "zod";

export const Role = z.enum(["patient", "doctor", "admin"]);
export type Role = z.infer<typeof Role>;

export const AppointmentStatus = z.enum(["booked", "completed", "cancelled"]);
export type AppointmentStatus = z.infer<typeof AppointmentStatus>;

export const MedicalRecordType = z.enum([
  "surgery",
  "hospitalization",
  "vaccination",
  "lab_report",
  "past_illness",
]);
export type MedicalRecordType = z.infer<typeof MedicalRecordType>;

export const Urgency = z.enum(["routine", "soon", "urgent"]);
export type Urgency = z.infer<typeof Urgency>;

export const NotificationType = z.enum([
  "appointment_booked",
  "appointment_cancelled",
  "summary_ready",
  "prescription_added",
  "interaction_alert",
]);
export type NotificationType = z.infer<typeof NotificationType>;

export const BloodGroup = z.enum([
  "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown",
]);
export type BloodGroup = z.infer<typeof BloodGroup>;
