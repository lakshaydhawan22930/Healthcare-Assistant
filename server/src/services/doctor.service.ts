import type { UpdateDoctorProfileInput } from "@meditrack/shared";
import { prisma } from "../db";
import { notFound } from "../lib/errors";

const withUser = {
  user: { select: { name: true, email: true, phone: true, createdAt: true } },
} as const;

/** The logged-in doctor's own profile (Doctor row + a few User fields). */
export async function getMyProfile(userId: number) {
  const doctor = await prisma.doctor.findUnique({ where: { userId }, include: withUser });
  if (!doctor) throw notFound("Doctor profile not found");
  return doctor;
}

/**
 * Edit doctor details. name/phone live on User; everything else on Doctor.
 * Touching Doctor via prisma.doctor.update bumps Doctor.updatedAt (@updatedAt),
 * which is the "last edited" timestamp the UI shows.
 */
export async function updateMyProfile(userId: number, input: UpdateDoctorProfileInput) {
  const existing = await prisma.doctor.findUnique({ where: { userId }, select: { id: true } });
  if (!existing) throw notFound("Doctor profile not found");

  const { name, phone, ...doc } = input;

  return prisma.$transaction(async (tx) => {
    if (name !== undefined || phone !== undefined) {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(name !== undefined ? { name } : {}),
          ...(phone !== undefined ? { phone } : {}),
        },
      });
    }
    return tx.doctor.update({
      where: { userId },
      data: {
        ...(name !== undefined ? { name } : {}), // keep the denormalized copy in sync
        ...(doc.specialty !== undefined ? { specialty: doc.specialty } : {}),
        ...(doc.hospital !== undefined ? { hospital: doc.hospital } : {}),
        ...(doc.city !== undefined ? { city: doc.city } : {}),
        ...(doc.state !== undefined ? { state: doc.state } : {}),
        ...(doc.area !== undefined ? { area: doc.area } : {}),
        ...(doc.consultationFee !== undefined ? { consultationFee: doc.consultationFee } : {}),
        ...(doc.bio !== undefined ? { bio: doc.bio } : {}),
      },
      include: withUser,
    });
  });
}
