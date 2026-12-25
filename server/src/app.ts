import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { authRouter } from "./routes/auth.routes";
import { profileRouter } from "./routes/profile.routes";
import { doctorsRouter } from "./routes/doctors.routes";
import { doctorRouter } from "./routes/doctor.routes";
import { appointmentsRouter } from "./routes/appointments.routes";
import { prescriptionsRouter } from "./routes/prescriptions.routes";
import { notificationsRouter } from "./routes/notifications.routes";
import { adminRouter } from "./routes/admin.routes";
import { uploadsRouter } from "./routes/uploads.routes";
import { errorHandler, notFoundHandler } from "./middleware/error";
import { LOCAL_BASE, LOCAL_PUBLIC_PREFIX } from "./storage/local";
import { config } from "./config";

export function buildApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  if (config.env === "development") app.use(morgan("dev"));

  app.get("/health", (_req, res) => res.json({ ok: true, ts: Date.now() }));

  // Dev-only static file serving for LocalStorage
  if (config.storage.driver === "local") {
    app.use(LOCAL_PUBLIC_PREFIX, express.static(LOCAL_BASE));
  }

  app.use("/auth", authRouter);
  app.use("/uploads", uploadsRouter);
  app.use("/profile", profileRouter);
  app.use("/doctor", doctorRouter);
  app.use("/doctors", doctorsRouter);
  app.use("/appointments", appointmentsRouter);
  app.use("/prescriptions", prescriptionsRouter);
  app.use("/notifications", notificationsRouter);
  app.use("/admin", adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
