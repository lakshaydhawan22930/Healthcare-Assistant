import type { NotificationType } from "@prisma/client";
import { prisma } from "../db";

export function notify(
  userId: number,
  type: NotificationType,
  title: string,
  body: string,
  payload: Record<string, unknown> = {}
) {
  return prisma.notification.create({
    data: { userId, type, title, body, payload: payload as object },
  });
}

export function listForUser(userId: number) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function markRead(userId: number, id: number) {
  await prisma.notification.updateMany({
    where: { id, userId, readAt: null },
    data: { readAt: new Date() },
  });
}
