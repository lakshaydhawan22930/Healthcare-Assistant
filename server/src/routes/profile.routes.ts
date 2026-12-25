import { Router } from "express";
import {
  medicalRecordSchema,
  medicationSchema,
  patientProfileSchema,
  updateMedicationSchema,
} from "@meditrack/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { requireAuth, requireRole } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import * as profile from "../services/profile.service";

export const profileRouter = Router();

profileRouter.use(requireAuth, requireRole("patient"));

profileRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json(await profile.getVault(req.auth!.sub));
  })
);

profileRouter.put(
  "/",
  validateBody(patientProfileSchema),
  asyncHandler(async (req, res) => {
    res.json(await profile.updateProfile(req.auth!.sub, req.body));
  })
);

profileRouter.post(
  "/records",
  validateBody(medicalRecordSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await profile.addRecord(req.auth!.sub, req.body));
  })
);

profileRouter.delete(
  "/records/:id",
  asyncHandler(async (req, res) => {
    await profile.deleteRecord(req.auth!.sub, Number(req.params.id));
    res.status(204).end();
  })
);

profileRouter.post(
  "/medications",
  validateBody(medicationSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await profile.addMedication(req.auth!.sub, req.body));
  })
);

profileRouter.patch(
  "/medications/:id",
  validateBody(updateMedicationSchema),
  asyncHandler(async (req, res) => {
    res.json(await profile.updateMedication(req.auth!.sub, Number(req.params.id), req.body));
  })
);

profileRouter.delete(
  "/medications/:id",
  asyncHandler(async (req, res) => {
    await profile.deleteMedication(req.auth!.sub, Number(req.params.id));
    res.status(204).end();
  })
);
