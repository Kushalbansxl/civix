"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
import { badRequest } from "@/server/errors";
import { setDepartmentActive } from "@/server/services/departments";

const schema = z.object({ departmentId: z.string().min(1).max(50), isActive: z.boolean() });

/** Turns a department on or off. */
export async function setDepartmentActiveAction(departmentId: string, isActive: boolean): Promise<ActionResult<null>> {
  return runAction(async () => {
    const admin = await requireApiPermission("departments:manage");
    const parsed = schema.safeParse({ departmentId, isActive });
    if (!parsed.success) throw badRequest("Invalid request.");

    await setDepartmentActive(admin, parsed.data.departmentId, parsed.data.isActive);
    refresh();
    return null;
  });
}
