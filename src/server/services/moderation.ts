import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { FlagStatus, NotificationType } from "@/generated/prisma/enums";
import { hasPermission } from "@/lib/auth/permissions";
import { formatReference } from "@/lib/issues/format";
import { commentContentSchema, FLAG_REASONS, type FlagReason } from "@/lib/validations/comment";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { badRequest, conflict, forbidden } from "@/server/errors";
import { commentEditedText, commentHiddenText } from "@/server/notifications/messages";

const ALREADY_REVIEWED = "This comment has already been reviewed. Reload the page.";

function assertCanModerate(admin: CurrentUser) {
  if (!hasPermission(admin.role, "content:moderate")) throw forbidden();
}

/**
 * Comments with open flags, most flagged first. Each comment appears ONCE,
 * however many people flagged it: one decision closes all of its flags.
 */
export async function listFlaggedComments(admin: CurrentUser) {
  assertCanModerate(admin);
  const comments = await db.comment.findMany({
    where: { hiddenAt: null, flags: { some: { status: FlagStatus.OPEN } } },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: {
      id: true,
      content: true,
      isOfficial: true,
      createdAt: true,
      issue: { select: { id: true, referenceNumber: true, title: true } },
      flags: { where: { status: FlagStatus.OPEN }, select: { reason: true } },
    },
  });

  return comments
    .map(({ flags, ...comment }) => {
      const reasons = new Map<string, number>();
      for (const { reason } of flags) reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
      return { ...comment, flagCount: flags.length, reasons: [...reasons].map(([label, count]) => ({ label, count })) };
    })
    .sort((a, b) => b.flagCount - a.flagCount);
}

/** Closes every open flag on a comment. Returns how many there were. */
async function closeFlags(tx: Prisma.TransactionClient, admin: CurrentUser, commentId: string, status: FlagStatus) {
  const { count } = await tx.contentFlag.updateMany({
    where: { commentId, status: FlagStatus.OPEN },
    data: { status, reviewedById: admin.id, reviewedAt: new Date() },
  });
  // Two admins at once: only the first finds open flags (like Decision S).
  if (count === 0) throw conflict(ALREADY_REVIEWED);
  return count;
}

/**
 * Hides a flagged citizen comment (Decision A4). It stays in the database,
 * and its author is told why (Decision A6). Official comments can't be
 * hidden: citizens must be able to rely on what an authority said.
 */
export async function hideFlaggedComment(admin: CurrentUser, commentId: string, reason: FlagReason): Promise<void> {
  assertCanModerate(admin);

  await db.$transaction(async (tx) => {
    const flagsClosed = await closeFlags(tx, admin, commentId, FlagStatus.ACTIONED);

    const comment = await tx.comment.findUniqueOrThrow({
      where: { id: commentId },
      select: { userId: true, isOfficial: true, issue: { select: { id: true, referenceNumber: true } } },
    });
    if (comment.isOfficial) throw badRequest("Official responses can't be hidden.");

    const { count } = await tx.comment.updateMany({
      where: { id: commentId, hiddenAt: null },
      data: {
        hiddenAt: new Date(),
        hiddenById: admin.id,
        hiddenReason: `Hidden by admin: ${FLAG_REASONS[reason]}`,
      },
    });
    if (count === 0) throw conflict(ALREADY_REVIEWED); // its author deleted it meanwhile
    await tx.roadIssue.update({ where: { id: comment.issue.id }, data: { commentCount: { decrement: 1 } } });

    await tx.notification.create({
      data: {
        userId: comment.userId,
        issueId: comment.issue.id,
        type: NotificationType.SYSTEM,
        ...commentHiddenText(formatReference(comment.issue.referenceNumber), reason),
      },
    });
    await tx.auditLog.create({
      data: {
        performedById: admin.id,
        action: "comment.hide",
        entityType: "Comment",
        entityId: commentId,
        metadata: { reason, flagsClosed },
      },
    });
  });
}

/**
 * Changes the text of a flagged OFFICIAL response, which can't be hidden or
 * deleted. An admin is putting words in an authority's mouth, so it always
 * leaves three traces: citizens see "Edited by an administrator", the audit
 * log keeps the original text, and the official is told.
 */
export async function editFlaggedOfficialComment(admin: CurrentUser, commentId: string, rawContent: string): Promise<void> {
  assertCanModerate(admin);
  const parsed = commentContentSchema.safeParse(rawContent);
  if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Invalid comment.");
  const content = parsed.data;

  await db.$transaction(async (tx) => {
    const flagsClosed = await closeFlags(tx, admin, commentId, FlagStatus.ACTIONED);

    const comment = await tx.comment.findUniqueOrThrow({
      where: { id: commentId },
      select: {
        content: true,
        userId: true,
        isOfficial: true,
        issue: { select: { id: true, referenceNumber: true } },
      },
    });
    // Nobody rewrites what a citizen said: their comment is hidden or left alone.
    if (!comment.isOfficial) throw badRequest("Only official responses can be edited.");
    if (comment.content === content) throw badRequest("Change the text, or dismiss the flag if it's fine.");

    await tx.comment.update({ where: { id: commentId }, data: { content, editedAt: new Date() } });

    // The author may be the admin who is editing: no need to tell yourself (Decision V).
    if (comment.userId !== admin.id) {
      await tx.notification.create({
        data: {
          userId: comment.userId,
          issueId: comment.issue.id,
          type: NotificationType.SYSTEM,
          ...commentEditedText(formatReference(comment.issue.referenceNumber)),
        },
      });
    }
    await tx.auditLog.create({
      data: {
        performedById: admin.id,
        action: "comment.edit",
        entityType: "Comment",
        entityId: commentId,
        metadata: { before: comment.content, after: content, flagsClosed },
      },
    });
  });
}

/** The comment is fine: closes its flags and tells nobody (Decision A7). */
export async function dismissFlags(admin: CurrentUser, commentId: string): Promise<void> {
  assertCanModerate(admin);

  await db.$transaction(async (tx) => {
    const flagsClosed = await closeFlags(tx, admin, commentId, FlagStatus.DISMISSED);
    await tx.auditLog.create({
      data: {
        performedById: admin.id,
        action: "comment.flags.dismiss",
        entityType: "Comment",
        entityId: commentId,
        metadata: { flagsClosed },
      },
    });
  });
}
