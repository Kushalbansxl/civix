import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@/generated/prisma/enums";
import { hasPermission, homePathForRole, type Permission } from "@/lib/auth/permissions";
import { forbidden, unauthorized } from "@/server/errors";
import { auth } from "./auth";

/**
 * Data Access Layer for authentication.
 *
 * Every server component, server action and route handler gets the user
 * from here — never from client input. Returns a narrow object so sensitive
 * fields (session token, etc.) are never passed to client components.
 */
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  /** Signed in with a temporary password: may do nothing until they choose their own. */
  mustChangePassword: boolean;
};

/** Where users with a temporary password are sent, whatever they tried to open. */
const CHANGE_PASSWORD_PATH = "/change-password";

/** The signed-in user, or null. Deduplicated per request via React `cache`. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const { user } = session;
  if (user.deactivatedAt) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    role: user.role as Role,
    mustChangePassword: user.mustChangePassword ?? false,
  };
});

/** For pages: redirects to /login when signed out, or to choose a password when it's temporary. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect(CHANGE_PASSWORD_PATH);
  return user;
}

/** For pages: redirects users who lack the permission to their own home. */
export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireUser();
  if (!hasPermission(user.role, permission)) redirect(homePathForRole(user.role));
  return user;
}

/**
 * For route handlers and server actions: throws an AppError (401/403)
 * instead of redirecting, so callers can return a proper error response.
 */
export async function requireApiPermission(permission: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw unauthorized();
  // Otherwise the page redirect could be skipped by calling an action directly.
  if (user.mustChangePassword) throw forbidden("Choose your own password first.");
  if (!hasPermission(user.role, permission)) throw forbidden();
  return user;
}
