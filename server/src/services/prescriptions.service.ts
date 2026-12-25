import type { CreatePrescriptionInput } from "@meditrack/shared";
import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { forbidden, notFound } from "../lib/errors";
import { aiEnabled } from "../ai/client";
import { aiExplainInteractions, deterministicExplanation } from "../ai/interaction.ai";
import { checkInteractions, type InteractionFinding } from "./interaction.service";
import { notify } from "./notification.service";

export async function createPrescription(doctorUserId: number, input: CreatePrescriptionInput) {
  const doctor = await prisma.doctor.findUnique({ where: { userId: doctorUserId } });
  if (!doctor) throw notFound("Doctor profile not found");

  const appt = await prisma.appointment.findUnique({
    where: { id: input.appointmentId },
    include: { patient: { include: { medications: { where: { isActive: true } } } } },
  });
  if (!appt) throw notFound("Appointment not found");
  if (appt.doctorId !== doctor.id) throw forbidden("Not your appointment");

  const newDrugNames = input.items.map((i) => i.drug);
  const findings = checkInteractions(
    newDrugNames,
    appt.patient.medications.map((m) => m.name),
    appt.patient.allergies
  );

  let explanation = null;
  if (findings.length) {
    explanation = aiEnabled
      ? await aiExplainInteractions(findings).catch(() => deterministicExplanation(findings))
      : deterministicExplanation(findings);
  }

  const [prescription] = await prisma.$transaction([
    prisma.prescription.create({
      data: {
        appointmentId: appt.id,
        patientId: appt.patientId,
        doctorId: doctor.id,
        diagnosisNotes: input.diagnosisNotes ?? "",
        items: input.items as unknown as Prisma.InputJsonValue,
        fileUrl: input.fileUrl,
      },
    }),
    prisma.appointment.update({ where: { id: appt.id }, data: { status: "completed" } }),
    ...input.items.map((item) =>
      prisma.medication.create({
        data: {
          patientId: appt.patientId,
          name: item.drug,
          dosage: item.dose,
          frequency: item.frequency,
          startDate: new Date(),
          endDate: item.durationDays
            ? new Date(Date.now() + item.durationDays * 86_400_000)
            : null,
          isActive: true,
          prescribedByDoctorId: doctor.id,
        },
      })
    ),
  ]);

  await notify(
    appt.patient.userId,
    "prescription_added",
    "New prescription added",
    `A prescription with ${input.items.length} item(s) was added to your vault.`,
    { appointmentId: appt.id }
  );

  if (findings.length && explanation) {
    const payload = { appointmentId: appt.id, findings, explanation };
    await notify(
      appt.patient.userId,
      "interaction_alert",
      "Possible drug interaction",
      explanation.summaryEn,
      payload
    );
    await notify(
      doctorUserId,
      "interaction_alert",
      "Interaction flagged on prescription you just saved",
      explanation.summaryEn,
      payload
    );
  }

  return {
    prescription,
    interaction: findings.length ? { findings, explanation } : null,
  };
}

export async function getForAppointment(
  userId: number,
  role: "patient" | "doctor" | "admin",
  appointmentId: number
) {
  const rx = await prisma.prescription.findUnique({
    where: { appointmentId },
    include: {
      doctor: { select: { userId: true, specialty: true, user: { select: { name: true } } } },
      patient: { select: { userId: true } },
    },
  });
  if (!rx) throw notFound("Prescription not found");
  const owns = role === "doctor" ? rx.doctor.userId === userId : rx.patient.userId === userId;
  if (!owns) throw forbidden();
  return rx;
}

/** Findings shape for interaction responses (re-exported for route typing). */
export type { InteractionFinding };
