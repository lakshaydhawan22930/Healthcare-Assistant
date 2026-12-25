import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { notFound } from "../lib/errors";
import { requireAuth } from "../middleware/auth";
import { prisma } from "../db";
import { searchDoctors } from "../services/doctors.service";

export const doctorsRouter = Router();

/**
 * GET /doctors?specialties=A&specialties=B&city=Bengaluru&area=Koramangala
 * Patient-facing discovery. Sorted: visited-before → same area → rating → fee.
 */
doctorsRouter.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const raw = req.query.specialties;
    const specialties = (Array.isArray(raw) ? raw : raw ? [raw] : []).map(String);
    const city = typeof req.query.city === "string" ? req.query.city : undefined;
    const area = typeof req.query.area === "string" ? req.query.area : undefined;

    const cards = await searchDoctors({
      patientUserId: req.auth!.sub,
      specialties: specialties.length ? specialties : undefined,
      city,
      area,
    });
    res.json(cards);
  })
);

/** GET /doctors/:id — one doctor, for the booking screen header. */
doctorsRouter.get(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const d = await prisma.doctor.findUnique({
      where: { id: Number(req.params.id) },
      include: { user: { select: { name: true } } },
    });
    if (!d) throw notFound("Doctor not found");
    res.json({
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
    });
  })
);
