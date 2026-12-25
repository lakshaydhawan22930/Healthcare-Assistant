import type {
  MedicalRecordInput,
  MedicationInput,
  PatientProfileInput,
  UpdateMedicationInput,
} from "@meditrack/shared";
import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { notFound } from "../lib/errors";

/** Full Medical Vault for the logged-in patient. */
export async function getVault(userId: number) {
  const profile = await prisma.patientProfile.findUnique({
    where: { userId },
    include: {
      user: { select: { name: true, email: true, phone: true } },
      medications: {
        orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
        include: { prescribedByDoctor: { include: { user: { select: { name: true } } } } },
      },
      medicalRecords: { orderBy: { recordDate: "desc" } },
    },
  });
  if (!profile) throw notFound("Patient profile not found");
  return profile;
}

export async function updateProfile(userId: number, input: PatientProfileInput) {
  return prisma.patientProfile.update({
    where: { userId },
    data: {
      age: input.age ?? null,
      bloodGroup: input.bloodGroup ?? "unknown",
      allergies: input.allergies ?? [],
      familyHistory: (input.familyHistory ?? []) as unknown as Prisma.InputJsonValue,
      chronicConditions: (input.chronicConditions ?? []) as unknown as Prisma.InputJsonValue,
    },
  });
}

async function profileIdForUser(userId: number): Promise<number> {
  const p = await prisma.patientProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!p) throw notFound("Patient profile not found");
  return p.id;
}

// ---- medical records ----
export async function addRecord(userId: number, input: MedicalRecordInput) {
  const patientId = await profileIdForUser(userId);
  return prisma.medicalRecord.create({
    data: {
      patientId,
      type: input.type,
      title: input.title,
      details: (input.details ?? {}) as unknown as Prisma.InputJsonValue,
      recordDate: new Date(input.recordDate),
      fileUrl: input.fileUrl,
      addedByUserId: userId,
    },
  });
}

export async function deleteRecord(userId: number, recordId: number) {
  const rec = await prisma.medicalRecord.findUnique({
    where: { id: recordId },
    include: { patient: { select: { userId: true } } },
  });
  if (!rec || rec.patient.userId !== userId) throw notFound("Record not found");
  await prisma.medicalRecord.delete({ where: { id: recordId } });
}

// ---- medications ----
export async function addMedication(userId: number, input: MedicationInput) {
  const patientId = await profileIdForUser(userId);
  return prisma.medication.create({
    data: {
      patientId,
      name: input.name,
      dosage: input.dosage,
      frequency: input.frequency,
      startDate: new Date(input.startDate),
      endDate: input.endDate ? new Date(input.endDate) : null,
      isActive: input.isActive ?? true,
      prescribedByDoctorId: input.prescribedByDoctorId ?? null,
    },
  });
}

export async function updateMedication(
  userId: number,
  medicationId: number,
  input: UpdateMedicationInput
) {
  const med = await prisma.medication.findUnique({
    where: { id: medicationId },
    include: { patient: { select: { userId: true } } },
  });
  if (!med || med.patient.userId !== userId) throw notFound("Medication not found");
  return prisma.medication.update({
    where: { id: medicationId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.dosage !== undefined ? { dosage: input.dosage } : {}),
      ...(input.frequency !== undefined ? { frequency: input.frequency } : {}),
      ...(input.endDate !== undefined ? { endDate: new Date(input.endDate) } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
}

export async function deleteMedication(userId: number, medicationId: number) {
  const med = await prisma.medication.findUnique({
    where: { id: medicationId },
    include: { patient: { select: { userId: true } } },
  });
  if (!med || med.patient.userId !== userId) throw notFound("Medication not found");
  await prisma.medication.delete({ where: { id: medicationId } });
}
