"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
import { badRequest } from "@/server/errors";
import { setCategoryActive } from "@/server/services/categories";

const schema = z.object({ categoryId: z.string().min(1).max(50), isActive: z.boolean() });

/** Shows a category on the report form, or hides it. */
export async function setCategoryActiveAction(categoryId: string, isActive: boolean): Promise<ActionResult<null>> {
  return runAction(async () => {
    const admin = await requireApiPermission("categories:manage");
    const parsed = schema.safeParse({ categoryId, isActive });
    if (!parsed.success) throw badRequest("Invalid request.");

    await setCategoryActive(admin, parsed.data.categoryId, parsed.data.isActive);
    refresh();
    return null;
  });
}
