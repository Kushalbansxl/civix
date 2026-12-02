"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { flagReasonSchema } from "@/lib/validations/comment";
import type { ActionResult } from "@/lib/action-result";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
import { badRequest } from "@/server/errors";
import { setVote, type VoteState } from "@/server/services/votes";
import {
  createComment,
  deleteOwnComment,
  flagComment,
  restoreOwnComment,
  type PublicComment,
} from "@/server/services/comments";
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

const addCommentSchema = z.object({
  issueId: z.string().min(1).max(50),
  // Only "is it a string of sane size?" here; the comment rules
  // (trim, 2–1000 chars, has letters) live in the service.
  content: z.string().max(5000),
});

/** Comment form → adds the signed-in user's comment to one issue. */
export async function addCommentAction(
  issueId: string,
  content: string,
): Promise<ActionResult<PublicComment>> {
  return runAction(async () => {
    const user = await requireApiPermission("issue:engage");

    const parsed = addCommentSchema.safeParse({ issueId, content });
    if (!parsed.success) throw badRequest("Invalid request.");

    const comment = await createComment(user, parsed.data.issueId, parsed.data.content);
    // Re-render the page on the server, so the new comment and the updated
    // comment count come from the database, the single source of truth.
    refresh();
    return comment;
  });
}

const commentIdSchema = z.string().min(1).max(50);

/**
 * Delete button → soft-deletes the user's own comment. No refresh() here:
 * the comment shows "Deleted · Undo" for 5 seconds, then the page refreshes.
 */
export async function deleteCommentAction(commentId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireApiPermission("issue:engage");
    const parsed = commentIdSchema.safeParse(commentId);
    if (!parsed.success) throw badRequest("Invalid request.");

    await deleteOwnComment(user, parsed.data);
    return null;
  });
}

/** Undo button → restores a comment the user deleted moments ago. */
export async function restoreCommentAction(commentId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireApiPermission("issue:engage");
    const parsed = commentIdSchema.safeParse(commentId);
    if (!parsed.success) throw badRequest("Invalid request.");

    await restoreOwnComment(user, parsed.data);
    return null;
  });
}

const flagCommentSchema = z.object({
  commentId: commentIdSchema,
  reason: flagReasonSchema,
});

/** Flag button → reports someone else's comment to the admins. */
export async function flagCommentAction(commentId: string, reason: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireApiPermission("issue:engage");
    const parsed = flagCommentSchema.safeParse({ commentId, reason });
    if (!parsed.success) throw badRequest("Invalid request.");

    await flagComment(user, parsed.data.commentId, parsed.data.reason);
    return null;
  });
}
