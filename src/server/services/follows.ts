import "server-only";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { notFound } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";
import { getIssueForViewer } from "@/server/services/issues";

/**
 * Sets whether `user` follows an issue ("set", not "toggle": idempotent).
 * Anyone may follow an issue they're allowed to see (Decision I).
 * Callers must check the user may engage ("issue:engage").
 */
export async function setFollow(
  user: CurrentUser,
  issueId: string,
  following: boolean,
): Promise<{ following: boolean }> {
  await enforceRateLimit("follow", user.id);

  const visibility = await getIssueForViewer(issueId, user);
  if (!visibility) {
    throw notFound("Report not found.");
  }

  const userId = user.id;

  if (following) {
    await db.issueFollower.upsert({
      where: { userId_issueId: { userId, issueId } }, // find by the unique pair
      create: { userId, issueId }, // missing → create it
      update: {}, // exists → change nothing
    });
  } else {
    await db.issueFollower.deleteMany({
      where: { userId, issueId },
    });
  }

  return { following };
}

/** Whether `userId` follows the issue. False when signed out. */
export async function isFollowing(
  issueId: string,
  userId: string | null,
): Promise<boolean> {
  
  if(!userId){
    return false;
  }
   const follower = await db.issueFollower.findUnique({
    where: {
      userId_issueId: { userId, issueId },
    },
    select: { id: true },
  });

  return follower !== null;
}
  

