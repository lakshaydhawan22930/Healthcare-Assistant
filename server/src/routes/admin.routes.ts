import { Router } from "express";

// TODO(step 2+): implement admin endpoints
export const adminRouter = Router();

adminRouter.use((_req, res) => {
  res.status(501).json({ error: "admin routes not implemented yet" });
});
