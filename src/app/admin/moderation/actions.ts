"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { flagReasonSchema } from "@/lib/validations/comment";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
import { badRequest } from "@/server/errors";
import { dismissFlags, editFlaggedOfficialComment, hideFlaggedComment } from "@/server/services/moderation";

const commentIdSchema = z.string().min(1).max(50);

/** Hides a flagged comment and tells its author why. */
export async function hideCommentAction(commentId: string, reason: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const admin = await requireApiPermission("content:moderate");
    const id = commentIdSchema.safeParse(commentId);
    const why = flagReasonSchema.safeParse(reason);
    if (!id.success || !why.success) throw badRequest("Invalid request.");

    await hideFlaggedComment(admin, id.data, why.data);
    refresh();
    return null;
  });
}

/** Changes a flagged official response. The service checks the text. */
export async function editCommentAction(commentId: string, content: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const admin = await requireApiPermission("content:moderate");
    const id = commentIdSchema.safeParse(commentId);
    const text = z.string().max(5000).safeParse(content);
    if (!id.success || !text.success) throw badRequest("Invalid request.");

    await editFlaggedOfficialComment(admin, id.data, text.data);
    refresh();
    return null;
  });
}

/** Closes the flags on a comment that is fine. */
export async function dismissFlagsAction(commentId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const admin = await requireApiPermission("content:moderate");
    const id = commentIdSchema.safeParse(commentId);
    if (!id.success) throw badRequest("Invalid request.");

    await dismissFlags(admin, id.data);
    refresh();
    return null;
  });
}
