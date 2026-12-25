import { Router } from "express";
import { bookAppointmentSchema, triageRequestSchema } from "@meditrack/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { requireAuth, requireRole } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import * as triageService from "../services/triage.service";
import * as appts from "../services/appointments.service";

export const appointmentsRouter = Router();

appointmentsRouter.use(requireAuth);

// AI touchpoint #1 — symptom text → ranked specialties + urgency
appointmentsRouter.post(
  "/triage",
  requireRole("patient"),
  validateBody(triageRequestSchema),
  asyncHandler(async (req, res) => {
    res.json(await triageService.triage(req.body.text));
  })
);

// Bookable slots for a doctor
appointmentsRouter.get(
  "/doctor/:doctorId/slots",
  requireRole("patient"),
  asyncHandler(async (req, res) => {
    res.json(await appts.doctorSlots(Number(req.params.doctorId)));
  })
);

// Book — creates appointment + pending summary + notifications + enqueues AI summary
appointmentsRouter.post(
  "/",
  requireRole("patient"),
  validateBody(bookAppointmentSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await appts.bookAppointment(req.auth!.sub, req.body));
  })
);

// Patient's own appointments
appointmentsRouter.get(
  "/mine",
  requireRole("patient"),
  asyncHandler(async (req, res) => {
    res.json(await appts.myAppointments(req.auth!.sub));
  })
);

// Doctor's appointment list
appointmentsRouter.get(
  "/doctor",
  requireRole("doctor"),
  asyncHandler(async (req, res) => {
    res.json(await appts.doctorAppointments(req.auth!.sub));
  })
);

// The AI Patient Summary for one appointment (doctor must own it)
appointmentsRouter.get(
  "/:id/summary",
  requireRole("doctor"),
  asyncHandler(async (req, res) => {
    res.json(await appts.appointmentSummaryForDoctor(req.auth!.sub, Number(req.params.id)));
  })
);
