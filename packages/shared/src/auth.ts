import { z } from "zod";
import { Role } from "./enums";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: Role,
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerPatientSchema = z.object({
  role: z.literal("patient"),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  password: z.string().min(8),
  age: z.number().int().min(0).max(120).optional(),
});
export type RegisterPatientInput = z.infer<typeof registerPatientSchema>;

export const registerDoctorSchema = z.object({
  role: z.literal("doctor"),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  password: z.string().min(8),
  specialty: z.string().min(2),
  hospital: z.string().min(2),
  city: z.string().min(2),
  state: z.string().min(2),
  area: z.string().min(1),
  consultationFee: z.number().int().min(0).default(0),
  bio: z.string().max(600).optional(),
});
export type RegisterDoctorInput = z.infer<typeof registerDoctorSchema>;

/** Fields a doctor may edit after registration (touches Doctor.updatedAt). */
export const updateDoctorProfileSchema = z
  .object({
    name: z.string().min(2).optional(),
    phone: z.string().min(8).optional(),
    specialty: z.string().min(2).optional(),
    hospital: z.string().min(2).optional(),
    city: z.string().min(2).optional(),
    state: z.string().min(2).optional(),
    area: z.string().min(1).optional(),
    consultationFee: z.number().int().min(0).optional(),
    bio: z.string().max(600).optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: "No fields to update" });
export type UpdateDoctorProfileInput = z.infer<typeof updateDoctorProfileSchema>;

export const registerSchema = z.discriminatedUnion("role", [
  registerPatientSchema,
  registerDoctorSchema,
]);
export type RegisterInput = z.infer<typeof registerSchema>;

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export const authUserSchema = z.object({
  id: z.number(),
  role: Role,
  name: z.string(),
  email: z.string().email(),
});
export type AuthUser = z.infer<typeof authUserSchema>;

export const authResponseSchema = z.object({
  user: authUserSchema,
  accessToken: z.string(),
  refreshToken: z.string(),
});
export type AuthResponse = z.infer<typeof authResponseSchema>;
