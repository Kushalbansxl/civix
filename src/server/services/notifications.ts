import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import type { NotificationType } from "@/generated/prisma/enums";
import type { NotificationText } from "@/server/notifications/messages";

type NotifyFollowersInput = NotificationText & {
  issueId: string;
  type: NotificationType;
  /** Who caused it. They are NOT notified about their own action (Decision V). */
  actorId: string;
};

/**
 * Fan-out on write: one notification row per follower of the issue.
 *
 * Takes the TRANSACTION client (`tx`), not `db`, so the notifications are
 * written in the same transaction as the change that caused them (Decision X):
 * either the change and its notifications are both saved, or neither is.
 *
 * Scale note: for a report with thousands of followers, this would move to a
 * background job (a queue) so the official's click doesn't wait for it.
 */
export async function notifyFollowers(tx: Prisma.TransactionClient, input: NotifyFollowersInput): Promise<number> {
  const followers = await tx.issueFollower.findMany({
    where: { issueId: input.issueId, userId: { not: input.actorId } },
    select: { userId: true },
  });
  if (followers.length === 0) return 0;

  const { count } = await tx.notification.createMany({
    data: followers.map(({ userId }) => ({
      userId,
      issueId: input.issueId,
      type: input.type,
      title: input.title,
      message: input.message,
    })),
  });
  return count;
}

/** The newest notifications of one user (their own only). */
export function listNotifications(userId: string, take = 50) {
  return db.notification.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
    select: {
      id: true,
      type: true,
      title: true,
      message: true,
      readAt: true,
      createdAt: true,
      issueId: true,
    },
  });
}

/** For the 🔔 badge. Uses the (userId, readAt, createdAt) index. */
export function countUnread(userId: string) {
  return db.notification.count({ where: { userId, readAt: null } });
}

/**
 * Marks one notification as read. `userId` in the WHERE means nobody can
 * mark someone else's notification, even with a guessed id.
 */
export async function markRead(userId: string, notificationId: string): Promise<void> {
  await db.notification.updateMany({
    where: { id: notificationId, userId, readAt: null },
    data: { readAt: new Date() },
  });
}

/** Marks all of the user's unread notifications as read. */
export async function markAllRead(userId: string): Promise<number> {
  const { count } = await db.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return count;
}
