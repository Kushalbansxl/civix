"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
import { badRequest } from "@/server/errors";
import { setVote, type VoteState } from "@/server/services/votes";
import { setFollow } from "@/server/services/follows";

const setVoteSchema = z.object({
  issueId: z.string().min(1).max(50),
  voted: z.boolean(),
});

const setFollowSchema = z.object({
  issueId: z.string().min(1).max(50),
  following: z.boolean(),
});

/** Upvote button → sets the signed-in user's vote on one issue. */
export async function setVoteAction(
  issueId: string,
  voted: boolean,
): Promise<ActionResult<VoteState>> {
  return runAction(async () => {
    const user = await requireApiPermission("issue:engage");

    const parsed = setVoteSchema.safeParse({ issueId, voted });
    if (!parsed.success) throw badRequest("Invalid request.");

    return setVote(user, parsed.data.issueId, parsed.data.voted);
  });
}

/** Follow button → sets whether the signed-in user follows one issue. */
export async function setFollowAction(
  issueId: string,
  following: boolean,
): Promise<ActionResult<{ following: boolean }>> {
  return runAction(async () => {
    const user = await requireApiPermission("issue:engage");

    const parsed = setFollowSchema.safeParse({ issueId, following });
    if (!parsed.success) throw badRequest("Invalid request.");

    return setFollow(user, parsed.data.issueId, parsed.data.following);
  });
}