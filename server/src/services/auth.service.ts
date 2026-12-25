import type { LoginInput, RegisterInput, AuthResponse } from "@meditrack/shared";
import { prisma } from "../db";
import { hashPassword, verifyPassword } from "../lib/password";
import { formatEntityCode } from "../lib/code";
import {
  generateRefreshToken,
  hashRefreshToken,
  refreshExpiryDate,
  signAccessToken,
} from "../lib/jwt";
import { conflict, unauthorized } from "../lib/errors";

async function issueTokens(user: {
  id: number;
  role: "patient" | "doctor" | "admin";
  name: string;
  email: string;
}): Promise<AuthResponse> {
  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
  });
  const { token: refreshToken, hash } = generateRefreshToken();
  await prisma.refreshToken.create({
    data: { userId: user.id, tokenHash: hash, expiresAt: refreshExpiryDate() },
  });
  return {
    user: { id: user.id, role: user.role, name: user.name, email: user.email },
    accessToken,
    refreshToken,
  };
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw conflict("Email already registered");

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.$transaction(async (tx) => {
    const u = await tx.user.create({
      data: { role: input.role, email: input.email, name: input.name, phone: input.phone, passwordHash },
    });

    if (input.role === "patient") {
      const profile = await tx.patientProfile.create({
        data: { userId: u.id, name: input.name, age: input.age ?? null },
      });
      await tx.patientProfile.update({
        where: { id: profile.id },
        data: { code: formatEntityCode(profile.id, profile.createdAt) },
      });
    } else {
      const doctor = await tx.doctor.create({
        data: {
          userId: u.id,
          name: input.name,
          specialty: input.specialty,
          hospital: input.hospital,
          city: input.city,
          state: input.state,
          area: input.area,
          consultationFee: input.consultationFee ?? 0,
          bio: input.bio,
        },
      });
      await tx.doctor.update({
        where: { id: doctor.id },
        data: { code: formatEntityCode(doctor.id, doctor.createdAt) },
      });
    }

    return u;
  });

  return issueTokens(user);
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || user.role !== input.role) throw unauthorized("Invalid credentials");
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) throw unauthorized("Invalid credentials");
  return issueTokens(user);
}

export async function refresh(refreshToken: string): Promise<AuthResponse> {
  const hash = hashRefreshToken(refreshToken);
  const row = await prisma.refreshToken.findUnique({
    where: { tokenHash: hash },
    include: { user: true },
  });
  if (!row || row.revokedAt || row.expiresAt < new Date()) {
    throw unauthorized("Invalid refresh token");
  }
  // rotate
  await prisma.refreshToken.update({
    where: { id: row.id },
    data: { revokedAt: new Date() },
  });
  return issueTokens(row.user);
}

export async function logout(refreshToken: string): Promise<void> {
  const hash = hashRefreshToken(refreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
