import "server-only";
import { isCommentable } from "@/lib/issues/engagement";
import { commentContentSchema } from "@/lib/validations/comment";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { badRequest, notFound } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";
import { canReviewIssue, getIssueForViewer } from "@/server/services/issues";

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

  const [comment] = await db.$transaction([
    db.comment.create({
      data: { issueId, userId: user.id, content: parsed.data, isOfficial },
      select: { id: true, content: true, isOfficial: true, createdAt: true },
    }),
    db.roadIssue.update({ where: { id: issueId }, data: { commentCount: { increment: 1 } } }),
  ]);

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
    select: { id: true, content: true, isOfficial: true, createdAt: true, userId: true },
  });

  // userId is only used to work out `isMine`, then dropped (like createdById in 6a).
  return comments.map(({ userId, ...comment }) => ({ ...comment, isMine: userId === viewerId }));
}
