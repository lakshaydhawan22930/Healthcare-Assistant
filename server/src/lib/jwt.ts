import crypto from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { config } from "../config";
import type { Role } from "@meditrack/shared";

export interface AccessTokenPayload {
  sub: number; // user id
  role: Role;
  name: string;
  email: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessTtl,
  } as SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, config.jwt.accessSecret) as unknown as AccessTokenPayload;
}

/** Refresh tokens are opaque random strings; only their hash is stored. */
export function generateRefreshToken(): { token: string; hash: string } {
  const token = crypto.randomBytes(48).toString("base64url");
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  return { token, hash };
}

export function hashRefreshToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function refreshExpiryDate(): Date {
  // parse "30d" / "15m" / "24h" style TTL
  const ttl = config.jwt.refreshTtl;
  const m = /^(\d+)([smhd])$/.exec(ttl);
  const now = Date.now();
  if (!m) return new Date(now + 30 * 864e5);
  const n = Number(m[1]);
  const unit = { s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[m[2] as "s" | "m" | "h" | "d"];
  return new Date(now + n * unit);
}
