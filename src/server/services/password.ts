import "server-only";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/validations/auth";
import { isDemoAccount } from "@/lib/demo";
import { auth } from "@/server/auth/auth";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { badRequest, validationError } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";

/**
 * The signed-in user chooses a new password. Better Auth checks the current
 * one and ends every OTHER session, so anyone still signed in elsewhere is out.
 *
 * The flag is cleared last: if that write failed, the user would simply be
 * asked again, never let in with the temporary password.
 */
export async function changeOwnPassword(user: CurrentUser, rawInput: ChangePasswordInput): Promise<void> {
  if (env.DEMO_MODE && isDemoAccount(user.email)) {
    throw badRequest("The shared demo accounts keep their password, so everyone can use them.");
  }
  const parsed = changePasswordSchema.safeParse(rawInput);
  if (!parsed.success) throw validationError(parsed.error);
  await enforceRateLimit("passwordChange", user.id);

  try {
    await auth.api.changePassword({
      headers: await headers(),
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: true,
      },
    });
  } catch (error) {
    if (error instanceof APIError && error.body?.code === "INVALID_PASSWORD") {
      throw badRequest("Your current password is incorrect.");
    }
    throw error;
  }

  await db.user.update({ where: { id: user.id }, data: { mustChangePassword: false } });
}
