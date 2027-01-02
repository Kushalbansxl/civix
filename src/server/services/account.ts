import "server-only";
import { verifyPassword } from "better-auth/crypto";
import { headers } from "next/headers";
import { Role } from "@/generated/prisma/enums";
import { anonymousDetails } from "@/lib/auth/deleted-account";
import { hasPermission } from "@/lib/auth/permissions";
import { isDemoAccount } from "@/lib/demo";
import { DELETE_WORD, deleteAccountSchema, type DeleteAccountInput } from "@/lib/validations/auth";
import { auth } from "@/server/auth/auth";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { badRequest, conflict, forbidden, validationError } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";

/** People without a password prove it's them by having signed in this recently. */
const RECENT_SIGN_IN_MS = 10 * 60 * 1000;

/** Official accounts belong to a position, and demo accounts to everyone. */
export function mayDeleteAccount(user: CurrentUser): boolean {
  return hasPermission(user.role, "account:delete") && !(env.DEMO_MODE && isDemoAccount(user.email));
}

async function passwordHashOf(userId: string): Promise<string | null> {
  const account = await db.account.findFirst({
    where: { userId, providerId: "credential" },
    select: { password: true },
  });
  return account?.password ?? null;
}

/** False for people who only ever signed in with Google. */
export async function hasPassword(userId: string): Promise<boolean> {
  return (await passwordHashOf(userId)) !== null;
}

/**
 * The signed-in citizen deletes their own account (Decision P1).
 *
 * The `users` row stays as an empty shell, because reports and comments must
 * point to an author. Everything that says WHO that was is erased, so the
 * reports stay useful to everyone without a name attached.
 */
export async function deleteOwnAccount(user: CurrentUser, rawInput: DeleteAccountInput): Promise<void> {
  if (!mayDeleteAccount(user)) throw forbidden("This account can't be deleted here.");
  const parsed = deleteAccountSchema.safeParse(rawInput);
  if (!parsed.success) throw validationError(parsed.error);
  await enforceRateLimit("accountDelete", user.id);

  // Being signed in isn't enough: it could be someone else at an unlocked phone.
  const hash = await passwordHashOf(user.id);
  if (hash) {
    if (!(await verifyPassword({ hash, password: parsed.data.confirmation }))) {
      throw badRequest("Your password is incorrect.");
    }
  } else {
    if (parsed.data.confirmation !== DELETE_WORD) throw badRequest(`Type ${DELETE_WORD} to confirm.`);
    const session = await auth.api.getSession({ headers: await headers() });
    const signedInAt = session ? new Date(session.session.createdAt).getTime() : 0;
    if (Date.now() - signedInAt > RECENT_SIGN_IN_MS) {
      throw badRequest("To be sure it's you, please sign out, sign in with Google again, and then delete your account.");
    }
  }

  // All or nothing: never an account that is half deleted.
  await db.$transaction(async (tx) => {
    const { count } = await tx.user.updateMany({
      where: { id: user.id, role: Role.CITIZEN, deactivatedAt: null },
      data: { ...anonymousDetails(), deactivatedAt: new Date() },
    });
    if (count === 0) throw conflict("This account has changed. Reload the page.");

    await tx.session.deleteMany({ where: { userId: user.id } }); // signed out everywhere
    await tx.account.deleteMany({ where: { userId: user.id } }); // the password and the Google link
    await tx.issueFollower.deleteMany({ where: { userId: user.id } });
    await tx.notification.deleteMany({ where: { userId: user.id } });

    // Upvotes go too. Otherwise someone could vote, delete, register again
    // with the same address, and vote again. One statement, so the counters
    // drop by exactly the votes that were removed.
    await tx.$executeRaw`
      WITH removed AS (DELETE FROM votes WHERE "userId" = ${user.id} RETURNING "issueId")
      UPDATE road_issues SET "upvoteCount" = "upvoteCount" - 1
      WHERE id IN (SELECT "issueId" FROM removed)`;

    // Two places that contain the address itself: unused codes and the code limit.
    await tx.verification.deleteMany({ where: { identifier: `forget-password-otp-${user.email}` } });
    await tx.rateLimit.deleteMany({ where: { key: `app:emailCode:${user.email}` } });
  });
}
