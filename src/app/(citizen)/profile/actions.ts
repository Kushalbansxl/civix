"use server";

import type { ActionResult } from "@/lib/action-result";
import type { DeleteAccountInput } from "@/lib/validations/auth";
import { runAction } from "@/server/action";
import { requireApiPermission } from "@/server/auth/session";
import { deleteOwnAccount } from "@/server/services/account";

export async function deleteAccountAction(input: DeleteAccountInput): Promise<ActionResult<null>> {
  return runAction(async () => {
    // WHO is deleted comes from the session, never from the browser's input.
    const user = await requireApiPermission("account:delete");
    await deleteOwnAccount(user, input);
    return null;
  });
}
