import { Role } from "@/generated/prisma/enums";

/**
 * Role → permission map. Pure data, safe to import on client and server.
 *
 * The client uses it only to decide what to *show*. Every protected server
 * operation re-checks it (see src/server/auth/session.ts), so hiding a button
 * is never the security boundary.
 *
 * Jurisdiction rules ("an official may only manage issues in their area")
 * are row-level and live in the issue services, not here.
 */
export const PERMISSIONS = {
  "issue:create": [Role.CITIZEN, Role.OFFICIAL, Role.ADMIN],
  "issue:engage": [Role.CITIZEN, Role.OFFICIAL, Role.ADMIN], // vote, comment, follow
  "account:delete": [Role.CITIZEN], // official accounts belong to a position
  "dashboard:access": [Role.OFFICIAL, Role.ADMIN],
  "issue:review": [Role.OFFICIAL, Role.ADMIN], // verify, reject, status, priority, assign
  "issue:review-any-jurisdiction": [Role.ADMIN],
  "content:moderate": [Role.ADMIN],
  "users:manage": [Role.ADMIN],
  "departments:manage": [Role.ADMIN],
  "categories:manage": [Role.ADMIN],
  "audit:view": [Role.ADMIN],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function hasPermission(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

/** Where each role lands after signing in. */
export function homePathForRole(role: Role): string {
  return role === Role.CITIZEN ? "/dashboard" : "/admin";
}
