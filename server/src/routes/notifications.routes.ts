import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { requireAuth } from "../middleware/auth";
import * as notifications from "../services/notification.service";

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json(await notifications.listForUser(req.auth!.sub));
  })
);

notificationsRouter.post(
  "/:id/read",
  asyncHandler(async (req, res) => {
    await notifications.markRead(req.auth!.sub, Number(req.params.id));
    res.status(204).end();
  })
);
