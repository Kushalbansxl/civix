"use server";

import type { ActionResult } from "@/lib/action-result";
import type { ChangePasswordInput } from "@/lib/validations/auth";
import { runAction } from "@/server/action";
import { getCurrentUser } from "@/server/auth/session";
import { unauthorized } from "@/server/errors";
import { changeOwnPassword } from "@/server/services/password";

/**
 * Uses getCurrentUser(), not requireApiPermission(): that one refuses users
 * with a temporary password, and this is exactly where they must get through.
 */
export async function changePasswordAction(input: ChangePasswordInput): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await getCurrentUser();
    if (!user) throw unauthorized();
    await changeOwnPassword(user, input);
    return null;
  });
}
