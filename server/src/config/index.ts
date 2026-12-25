import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

/**
 * Config loader. Reads from process.env in dev.
 * In prod (CONFIG_SOURCE=ssm) a loader would hydrate process.env from
 * AWS SSM Parameter Store before this module is imported (see infra/).
 */
function req(key: string, fallback?: string): string {
  const v = process.env[key] ?? fallback;
  if (v === undefined) throw new Error(`Missing required env var: ${key}`);
  return v;
}

export const config = {
  env: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: req("DATABASE_URL"),

  jwt: {
    accessSecret: req("JWT_ACCESS_SECRET", "dev-access-secret-change-me"),
    refreshSecret: req("JWT_REFRESH_SECRET", "dev-refresh-secret-change-me"),
    accessTtl: process.env.JWT_ACCESS_TTL ?? "15m",
    refreshTtl: process.env.JWT_REFRESH_TTL ?? "30d",
  },

  ai: {
    apiKey: process.env.ANTHROPIC_API_KEY ?? "",
    model: process.env.AI_MODEL ?? "claude-opus-5",
    enabled: Boolean(process.env.ANTHROPIC_API_KEY),
  },

  storage: {
    driver: (process.env.STORAGE_DRIVER ?? "local") as "local" | "s3",
    localDir: process.env.STORAGE_LOCAL_DIR ?? "./uploads",
    s3Bucket: process.env.S3_BUCKET ?? "",
    s3Region: process.env.S3_REGION ?? "ap-south-1",
  },

  email: {
    enabled: process.env.EMAIL_ENABLED === "true",
    from: process.env.EMAIL_FROM ?? "MediTrack <no-reply@meditrack.app>",
    smtp: {
      host: process.env.SMTP_HOST ?? "",
      port: Number(process.env.SMTP_PORT ?? 587),
      user: process.env.SMTP_USER ?? "",
      pass: process.env.SMTP_PASS ?? "",
    },
  },
};

export type Config = typeof config;
