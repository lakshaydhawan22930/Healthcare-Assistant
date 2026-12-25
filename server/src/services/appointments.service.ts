import type { BookAppointmentInput } from "@meditrack/shared";
import { prisma } from "../db";
import { badRequest, conflict, notFound } from "../lib/errors";
import { jobs } from "./jobs";
import { notify } from "./notification.service";
import { generateSummary } from "./summary.service";

const DAY_MS = 86_400_000;

export interface Slot {
  start: string; // ISO
  end: string; // ISO
}

/** Bookable slots for a doctor over the next `days`, minus past times and taken slots. */
export async function doctorSlots(doctorId: number, days = 10): Promise<Slot[]> {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: { availability: true },
  });
  if (!doctor) throw notFound("Doctor not found");

  const now = new Date();
  const horizon = new Date(now.getTime() + days * DAY_MS);

  const taken = await prisma.appointment.findMany({
    where: {
      doctorId,
      status: { not: "cancelled" },
      slotStart: { gte: now, lte: horizon },
    },
    select: { slotStart: true },
  });
  const takenSet = new Set(taken.map((t) => t.slotStart.getTime()));

  const slots: Slot[] = [];
  for (let d = 0; d < days; d++) {
    const day = new Date(now.getTime() + d * DAY_MS);
    const windows = doctor.availability.filter((a) => a.weekday === day.getDay());
    for (const w of windows) {
      const [sh, sm] = w.startTime.split(":").map(Number);
      const [eh, em] = w.endTime.split(":").map(Number);
      const start = new Date(day);
      start.setHours(sh, sm, 0, 0);
      const end = new Date(day);
      end.setHours(eh, em, 0, 0);

      for (let t = start.getTime(); t + w.slotMinutes * 60_000 <= end.getTime(); t += w.slotMinutes * 60_000) {
        if (t <= now.getTime()) continue;
        if (takenSet.has(t)) continue;
        slots.push({
          start: new Date(t).toISOString(),
          end: new Date(t + w.slotMinutes * 60_000).toISOString(),
        });
      }
    }
  }
  return slots.sort((a, b) => a.start.localeCompare(b.start));
}

export async function bookAppointment(patientUserId: number, input: BookAppointmentInput) {
  const patient = await prisma.patientProfile.findUnique({
    where: { userId: patientUserId },
    include: { user: { select: { name: true } } },
  });
  if (!patient) throw notFound("Patient profile not found");

  const doctor = await prisma.doctor.findUnique({
    where: { id: input.doctorId },
    include: { user: { select: { name: true } } },
  });
  if (!doctor || !doctor.verified) throw notFound("Doctor not available");

  const slotStart = new Date(input.slotStart);
  const slotEnd = new Date(input.slotEnd);
  if (isNaN(slotStart.getTime()) || slotStart.getTime() <= Date.now()) {
    throw badRequest("That time slot is in the past");
  }

  const appointment = await prisma.$transaction(async (tx) => {
    const clash = await tx.appointment.findFirst({
      where: { doctorId: doctor.id, slotStart, status: { not: "cancelled" } },
      select: { id: true },
    });
    if (clash) throw conflict("That slot was just taken — pick another");

    const created = await tx.appointment.create({
      data: {
        patientId: patient.id,
        doctorId: doctor.id,
        slotStart,
        slotEnd,
        symptomText: input.symptomText,
        suggestedSpecialties: input.suggestedSpecialties ?? [],
        status: "booked",
        summary: { create: { status: "pending" } },
      },
      include: { summary: true },
    });
    return created;
  });

  const whenLabel = slotStart.toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  await notify(
    patientUserId,
    "appointment_booked",
    "Appointment confirmed",
    `Booked with ${doctor.user.name} on ${whenLabel}.`,
    { appointmentId: appointment.id }
  );
  await notify(
    doctor.userId,
    "appointment_booked",
    "New appointment booked",
    `${patient.user.name} — ${whenLabel}. AI patient summary is generating.`,
    { appointmentId: appointment.id }
  );

  // Fire the AI Patient Summary job (async; retries internally).
  jobs.enqueue(`summary:${appointment.id}`, () => generateSummary(appointment.id));

  return appointment;
}

export async function myAppointments(patientUserId: number) {
  const patient = await prisma.patientProfile.findUnique({
    where: { userId: patientUserId },
    select: { id: true },
  });
  if (!patient) return [];
  return prisma.appointment.findMany({
    where: { patientId: patient.id },
    orderBy: { slotStart: "desc" },
    include: {
      doctor: { include: { user: { select: { name: true } } } },
      prescription: { select: { id: true } },
    },
  });
}

export async function doctorAppointments(doctorUserId: number) {
  const doctor = await prisma.doctor.findUnique({
    where: { userId: doctorUserId },
    select: { id: true },
  });
  if (!doctor) return [];
  return prisma.appointment.findMany({
    where: { doctorId: doctor.id },
    orderBy: { slotStart: "asc" },
    include: {
      patient: { include: { user: { select: { name: true } } } },
      summary: { select: { status: true } },
    },
  });
}

export async function appointmentSummaryForDoctor(doctorUserId: number, appointmentId: number) {
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      doctor: { select: { userId: true } },
      patient: { include: { user: { select: { name: true } } } },
      summary: true,
      prescription: true,
    },
  });
  if (!appt || appt.doctor.userId !== doctorUserId) throw notFound("Appointment not found");
  return {
    appointment: {
      id: appt.id,
      slotStart: appt.slotStart,
      status: appt.status,
      patientName: appt.patient.user.name,
      symptomText: appt.symptomText,
    },
    summary: appt.summary,
    prescription: appt.prescription,
  };
}
