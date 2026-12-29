import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { isCommentable } from "@/lib/issues/engagement";
import { commentContentSchema, FLAG_REASONS, type FlagReason } from "@/lib/validations/comment";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { badRequest, forbidden, notFound } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";
import { formatReference } from "@/lib/issues/format";
import { commentText } from "@/server/notifications/messages";
import { canReviewIssue, getIssueForViewer } from "@/server/services/issues";
import { notifyFollowers } from "@/server/services/notifications";

/**
 * What the page gets for each comment. No names or user ids (Decision K):
 * only whether it's an official reply (Decision L) and whether it's the
 * viewer's own (for "Delete" in Step 4).
 */
export type PublicComment = {
  id: string;
  content: string;
  isOfficial: boolean;
  isMine: boolean;
  createdAt: Date;
  /** Set when an admin edited a flagged official response. */
  editedAt: Date | null;
};

/**
 * Adds a comment by `user` to an issue.
 *
 * Rules (whatever calls this):
 *  - content validated with the shared schema (trimmed, 2–1000 chars, has letters)
 *  - only on issues the user may see (same visibility as viewing them)
 *  - only on active issues (Decision J)
 *  - marked official only if the user reviews issues in THIS area
 *  - the comment and commentCount change together, in one transaction
 *  - rate-limited per user
 *
 * Callers must check the user may engage ("issue:engage").
 */
export async function createComment(user: CurrentUser, issueId: string, rawContent: string): Promise<PublicComment> {
  const parsed = commentContentSchema.safeParse(rawContent);
  // One text field, so report its first problem as the message.
  if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Invalid comment.");

  await enforceRateLimit("comment", user.id);

  const found = await getIssueForViewer(issueId, user);
  if (!found) throw notFound("Report not found.");
  if (!isCommentable(found.issue.status)) throw badRequest("Comments are closed for this report.");

  const isOfficial = await canReviewIssue(found.issue, user);

  const comment = await db.$transaction(async (tx) => {
    const created = await tx.comment.create({
      data: { issueId, userId: user.id, content: parsed.data, isOfficial },
      select: { id: true, content: true, isOfficial: true, createdAt: true, editedAt: true },
    });
    await tx.roadIssue.update({ where: { id: issueId }, data: { commentCount: { increment: 1 } } });

    // Followers hear about it (Decision U), except the commenter (Decision V).
    const reference = formatReference(found.issue.referenceNumber);
    await notifyFollowers(tx, {
      issueId,
      actorId: user.id,
      type: isOfficial ? "OFFICIAL_RESPONSE" : "NEW_COMMENT",
      ...commentText(reference, isOfficial ? `Official · ${found.issue.city}` : null),
    });
    return created;
  });

  return { ...comment, isMine: true };
}

/**
 * Visible comments on an issue, oldest first (a conversation reads top to
 * bottom). Hidden (moderated) comments stay in the database but are left out.
 * Callers must already have checked the viewer may see the issue.
 */
export async function listComments(issueId: string, viewerId: string | null): Promise<PublicComment[]> {
  const comments = await db.comment.findMany({
    where: { issueId, hiddenAt: null },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: 200,
    select: { id: true, content: true, isOfficial: true, createdAt: true, editedAt: true, userId: true },
  });

  // userId is only used to work out `isMine`, then dropped (like createdById in 6a).
  return comments.map(({ userId, ...comment }) => ({ ...comment, isMine: userId === viewerId }));
}

/** Why a comment is hidden (stored in `hiddenReason`; moderator reasons come with the Admin module). */
export const HIDDEN_BY_AUTHOR = "Deleted by author";

/** How long "Undo" works after deleting (the UI offers 5 s; this leaves room for slow networks). */
const UNDO_WINDOW_MS = 30_000;

/**
 * The author deletes their own comment (Decision M): a SOFT delete. The
 * comment is hidden from everyone but kept in the database (accountability),
 * and commentCount goes down by one.
 *
 * Official responses can't be deleted by their author (Decision N): citizens
 * must be able to rely on what an authority said.
 */
export async function deleteOwnComment(user: CurrentUser, commentId: string): Promise<void> {
  await enforceRateLimit("commentDelete", user.id);

  const comment = await db.comment.findFirst({
    where: { id: commentId, hiddenAt: null },
    select: { userId: true, isOfficial: true, issueId: true },
  });
  // Someone else's comment looks exactly like a missing one: nothing leaks.
  if (!comment || comment.userId !== user.id) throw notFound("Comment not found.");
  if (comment.isOfficial) throw forbidden("Official responses can't be deleted.");

  await db.$transaction(async (tx) => {
    // `hiddenAt: null` in the WHERE makes this safe against double-clicks:
    // only the first request finds a visible comment to hide (count = 1).
    const { count } = await tx.comment.updateMany({
      where: { id: commentId, hiddenAt: null },
      data: { hiddenAt: new Date(), hiddenById: user.id, hiddenReason: HIDDEN_BY_AUTHOR },
    });
    if (count > 0) {
      await tx.roadIssue.update({ where: { id: comment.issueId }, data: { commentCount: { decrement: 1 } } });
    }
  });
}

/**
 * "Undo" right after deleting: brings the comment back, but only if the
 * author deleted it themselves moments ago (never one hidden by a moderator).
 */
export async function restoreOwnComment(user: CurrentUser, commentId: string): Promise<void> {
  const comment = await db.comment.findFirst({ where: { id: commentId }, select: { issueId: true } });
  if (!comment) throw notFound("Comment not found.");

  const restored = await db.$transaction(async (tx) => {
    const { count } = await tx.comment.updateMany({
      where: {
        id: commentId,
        userId: user.id,
        hiddenById: user.id,
        hiddenReason: HIDDEN_BY_AUTHOR,
        hiddenAt: { gte: new Date(Date.now() - UNDO_WINDOW_MS) },
      },
      data: { hiddenAt: null, hiddenById: null, hiddenReason: null },
    });
    if (count > 0) {
      await tx.roadIssue.update({ where: { id: comment.issueId }, data: { commentCount: { increment: 1 } } });
    }
    return count > 0;
  });
  if (!restored) throw badRequest("It's too late to undo. The comment stays deleted.");
}

/**
 * Flags someone else's comment for admin review (Decision O: nothing is
 * hidden automatically; admins see flagged comments and decide).
 *
 * Rules:
 *  - only comments on issues the user may see, and only visible comments
 *  - not your own comment
 *  - one flag per user per comment: enforced by the DATABASE
 *    (@@unique([reporterId, commentId]), your migration)
 *  - rate-limited per user
 */
export async function flagComment(user: CurrentUser, commentId: string, reason: FlagReason): Promise<void> {
  await enforceRateLimit("flag", user.id);

  const comment = await db.comment.findFirst({
    where: { id: commentId, hiddenAt: null },
    select: { userId: true, issueId: true },
  });
  if (!comment || !(await getIssueForViewer(comment.issueId, user))) throw notFound("Comment not found.");
  if (comment.userId === user.id) throw badRequest("You can't flag your own comment.");

  try {
    await db.contentFlag.create({
      data: { commentId, reporterId: user.id, reason: FLAG_REASONS[reason] },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw badRequest("You've already flagged this comment. An admin will review it.");
    }
    throw error;
  }
}
