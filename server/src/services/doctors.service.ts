import { prisma } from "../db";

const DAY_MS = 86_400_000;

/** Next upcoming slot start for a doctor, derived from weekly availability. */
function nextSlot(
  availability: { weekday: number; startTime: string }[]
): string | null {
  if (!availability.length) return null;
  const now = new Date();
  for (let add = 0; add < 14; add++) {
    const d = new Date(now.getTime() + add * DAY_MS);
    const slot = availability.find((a) => a.weekday === d.getDay());
    if (!slot) continue;
    const [h, m] = slot.startTime.split(":").map(Number);
    const start = new Date(d);
    start.setHours(h, m, 0, 0);
    if (start.getTime() > now.getTime()) return start.toISOString();
  }
  return null;
}

export interface DoctorSearchParams {
  patientUserId: number;
  specialties?: string[];
  city?: string;
  area?: string;
}

export async function searchDoctors(params: DoctorSearchParams) {
  const { patientUserId, specialties, city, area } = params;

  const patient = await prisma.patientProfile.findUnique({
    where: { userId: patientUserId },
    select: { id: true },
  });

  const doctors = await prisma.doctor.findMany({
    where: {
      verified: true,
      ...(specialties?.length ? { specialty: { in: specialties } } : {}),
      ...(city ? { city: { equals: city, mode: "insensitive" } } : {}),
    },
    include: {
      user: { select: { name: true } },
      availability: { select: { weekday: true, startTime: true } },
    },
  });

  // Which of these has the patient seen before?
  const visitedIds = new Set<number>();
  if (patient) {
    const past = await prisma.appointment.findMany({
      where: { patientId: patient.id, doctorId: { in: doctors.map((d) => d.id) } },
      select: { doctorId: true },
      distinct: ["doctorId"],
    });
    past.forEach((p) => visitedIds.add(p.doctorId));
  }

  const cards = doctors.map((d) => ({
    id: d.id,
    name: d.user.name,
    specialty: d.specialty,
    hospital: d.hospital,
    city: d.city,
    state: d.state,
    area: d.area,
    rating: d.rating,
    consultationFee: d.consultationFee,
    bio: d.bio ?? null,
    visitedBefore: visitedIds.has(d.id),
    sameArea: !!area && d.area.toLowerCase() === area.toLowerCase(),
    nextSlot: nextSlot(d.availability),
  }));

  // Sort: visited-before → same area → rating → cheaper fee
  cards.sort(
    (a, b) =>
      Number(b.visitedBefore) - Number(a.visitedBefore) ||
      Number(b.sameArea) - Number(a.sameArea) ||
      b.rating - a.rating ||
      a.consultationFee - b.consultationFee
  );

  return cards;
}
