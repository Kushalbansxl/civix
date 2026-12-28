"use server";

import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import type { CreateStaffInput, HandOverInput } from "@/lib/validations/staff";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
import { createStaffAccount, handOverAccount } from "@/server/services/staff";

/** What the admin passes on to the person. The password is never shown again. */
export type NewCredentials = { email: string; temporaryPassword: string };

/** Creates an official or admin account. The service validates the input. */
export async function createStaffAction(input: CreateStaffInput): Promise<ActionResult<NewCredentials>> {
  return runAction(async () => {
    const admin = await requireApiPermission("users:manage");
    const { email, temporaryPassword } = await createStaffAccount(admin, input);
    refresh(); // the new account appears in the list
    return { email, temporaryPassword };
  });
}

/** Gives a position's account to a new person. */
export async function handOverAction(input: HandOverInput): Promise<ActionResult<NewCredentials>> {
  return runAction(async () => {
    const admin = await requireApiPermission("users:manage");
    const credentials = await handOverAccount(admin, input);
    refresh(); // the "Temporary password" badge appears
    return credentials;
  });
}
