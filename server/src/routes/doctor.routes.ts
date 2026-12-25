import { Router } from "express";
import { updateDoctorProfileSchema } from "@meditrack/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { requireAuth, requireRole } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import * as doctor from "../services/doctor.service";

/** Doctor-self endpoints (own profile). Patient-facing doctor search is /doctors. */
export const doctorRouter = Router();

doctorRouter.use(requireAuth, requireRole("doctor"));

doctorRouter.get(
  "/me",
  asyncHandler(async (req, res) => {
    res.json(await doctor.getMyProfile(req.auth!.sub));
  })
);

doctorRouter.patch(
  "/me",
  validateBody(updateDoctorProfileSchema),
  asyncHandler(async (req, res) => {
    res.json(await doctor.updateMyProfile(req.auth!.sub, req.body));
  })
);
