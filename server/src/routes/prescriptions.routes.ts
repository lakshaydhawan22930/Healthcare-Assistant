import path from "node:path";
import { randomUUID } from "node:crypto";
import { Router } from "express";
import multer from "multer";
import { createPrescriptionSchema } from "@meditrack/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { badRequest } from "../lib/errors";
import { requireAuth, requireRole } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { storage } from "../storage";
import { aiEnabled } from "../ai/client";
import { aiExtractRx } from "../ai/rxExtract.ai";
import * as prescriptions from "../services/prescriptions.service";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

export const prescriptionsRouter = Router();

prescriptionsRouter.use(requireAuth);

/**
 * POST /prescriptions/extract (multipart, field "file") — doctor only.
 * AI touchpoint #3: stores the photo AND (if it's an image) runs vision extraction
 * so the doctor can review/correct before saving.
 */
prescriptionsRouter.post(
  "/extract",
  requireRole("doctor"),
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw badRequest("No file uploaded (field name must be 'file')");
    const key = `rx/${req.auth!.sub}/${Date.now()}-${randomUUID()}${path.extname(req.file.originalname)}`;
    const { url } = await storage.put(key, req.file.buffer, req.file.mimetype);

    let extraction = { items: [] as unknown[], diagnosisNotes: "", unreadableSections: [] as string[] };
    if (aiEnabled && req.file.mimetype.startsWith("image/")) {
      try {
        extraction = await aiExtractRx(req.file.buffer.toString("base64"), req.file.mimetype);
      } catch (err) {
        console.warn("Rx extraction failed, returning empty items:", (err as Error).message);
      }
    }
    res.status(201).json({ url, ...extraction });
  })
);

prescriptionsRouter.post(
  "/",
  requireRole("doctor"),
  validateBody(createPrescriptionSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await prescriptions.createPrescription(req.auth!.sub, req.body));
  })
);

prescriptionsRouter.get(
  "/:appointmentId",
  asyncHandler(async (req, res) => {
    res.json(
      await prescriptions.getForAppointment(
        req.auth!.sub,
        req.auth!.role,
        Number(req.params.appointmentId)
      )
    );
  })
);
