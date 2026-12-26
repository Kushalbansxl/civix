"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
import { badRequest } from "@/server/errors";
import { markAllRead, markRead } from "@/server/services/notifications";

const notificationIdSchema = z.string().min(1).max(50);

/** Marks one of the user's notifications as read. */
export async function markReadAction(
  notificationId: string,
): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireApiPermission("issue:engage"); 

    const parsed = notificationIdSchema.safeParse(notificationId); 
    if (!parsed.success) throw badRequest("Invalid request.");

    await markRead(user.id, parsed.data);
    refresh(); 
    return null; 
  });
}

/** Marks all of the user's notifications as read. */
export async function markAllReadAction(): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireApiPermission("issue:engage");

    await markAllRead(user.id);
    refresh();
    return null;
  });
}
