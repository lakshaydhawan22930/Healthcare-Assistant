import path from "node:path";
import { randomUUID } from "node:crypto";
import { Router } from "express";
import multer from "multer";
import { asyncHandler } from "../lib/asyncHandler";
import { badRequest } from "../lib/errors";
import { requireAuth } from "../middleware/auth";
import { storage } from "../storage";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

export const uploadsRouter = Router();

/**
 * POST /uploads  (multipart, field "file")
 * Dev: writes to ./uploads and returns a /files/... URL.
 * Prod: would return an S3 URL via the same storage interface.
 */
uploadsRouter.post(
  "/",
  requireAuth,
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw badRequest("No file uploaded (field name must be 'file')");
    const ext = path.extname(req.file.originalname) || "";
    const key = `${req.auth!.sub}/${Date.now()}-${randomUUID()}${ext}`;
    const { url } = await storage.put(key, req.file.buffer, req.file.mimetype);
    res.status(201).json({ url, name: req.file.originalname, size: req.file.size });
  })
);
