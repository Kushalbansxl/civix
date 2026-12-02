import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { isVotable } from "@/lib/issues/engagement";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { badRequest, notFound } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";

export type VoteState = { voted: boolean; upvoteCount: number };

/** Prisma's error code for "a unique constraint would be violated". */
const UNIQUE_VIOLATION = "P2002";

/**
 * Sets the user's upvote on an issue to `voted` (true = upvoted).
 *
 * "Set", not "toggle": the client says the state it wants. Sending
 * "voted: true" twice (a double-click, a retried request) leaves ONE vote,
 * where a toggle would vote and then un-vote. This is called idempotency.
 *
 * Rules (whatever calls this):
 *  - one vote per user per issue: enforced by the DATABASE
 *    (@@unique([userId, issueId])), so even simultaneous requests can't
 *    create two
 *  - the vote row and upvoteCount change together, in one transaction,
 *    and the counter uses atomic increment/decrement
 *  - only active issues (ACTIVE_STATUSES, Decision G); others are locked
 *  - rate-limited per user
 *
 * Callers must check the user may engage ("issue:engage").
 */
export async function setVote(user: CurrentUser, issueId: string, voted: boolean): Promise<VoteState> {
  await enforceRateLimit("vote", user.id);

  const issue = await db.roadIssue.findFirst({
    where: { id: issueId, deletedAt: null },
    select: { status: true },
  });
  if (!issue) throw notFound("Report not found.");
  if (!isVotable(issue.status)) throw badRequest("Voting is closed for this report.");

  if (voted) {
    try {
      // Both writes or neither: if the vote insert fails, the +1 is rolled back too.
      await db.$transaction([
        db.vote.create({ data: { userId: user.id, issueId } }),
        db.roadIssue.update({ where: { id: issueId }, data: { upvoteCount: { increment: 1 } } }),
      ]);
    } catch (error) {
      // Already voted (double-click, two tabs…): the database refused the
      // duplicate, which is exactly the state the user asked for.
      const alreadyVoted =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_VIOLATION;
      if (!alreadyVoted) throw error;
    }
  } else {
    await db.$transaction(async (tx) => {
      // deleteMany tells us HOW MANY rows it removed: 0 means "wasn't voted",
      // so we only decrement when a vote really disappeared.
      const { count } = await tx.vote.deleteMany({ where: { userId: user.id, issueId } });
      if (count > 0) {
        await tx.roadIssue.update({ where: { id: issueId }, data: { upvoteCount: { decrement: count } } });
      }
    });
  }

  return getVoteState(issueId, user.id);
}

/** Current count, and whether `userId` (if any) has upvoted. */
export async function getVoteState(issueId: string, userId: string | null): Promise<VoteState> {
  const [issue, vote] = await Promise.all([
    db.roadIssue.findUniqueOrThrow({ where: { id: issueId }, select: { upvoteCount: true } }),
    userId
      ? db.vote.findUnique({ where: { userId_issueId: { userId, issueId } }, select: { id: true } })
      : null,
  ]);
  return { voted: vote !== null, upvoteCount: issue.upvoteCount };
}
