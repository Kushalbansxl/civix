import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { Prisma } from "@/generated/prisma/client";
import { Role } from "@/generated/prisma/enums";
import { hasPermission } from "@/lib/auth/permissions";
import {
  createStaffSchema,
  handOverSchema,
  type CreateStaffInput,
  type HandOverInput,
} from "@/lib/validations/staff";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { badRequest, forbidden, notFound, validationError } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";

// No 0/O or 1/l/I: someone may have to read this aloud or copy it by hand.
const PASSWORD_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

/** 16 random characters from the crypto generator (Math.random is guessable). */
function temporaryPassword(): string {
  return Array.from({ length: 16 }, () => PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)]).join("");
}

/**
 * These functions hand out power, so they check the permission themselves as
 * well as in the server action: forgetting it in one caller must not be
 * enough to create an admin.
 */
function assertCanManageUsers(admin: CurrentUser) {
  if (!hasPermission(admin.role, "users:manage")) throw forbidden();
}

/**
 * An admin creates an official or admin account (Decision A1).
 *
 * Returns the temporary password ONCE, to be passed on. Only its hash is
 * stored, and it never goes into the audit log.
 */
export async function createStaffAccount(admin: CurrentUser, rawInput: CreateStaffInput) {
  assertCanManageUsers(admin);
  const parsed = createStaffSchema.safeParse(rawInput);
  if (!parsed.success) throw validationError(parsed.error);
  const input = parsed.data;
  await enforceRateLimit("staffAccount", admin.id);

  const departmentId = input.role === Role.OFFICIAL ? input.departmentId : null;
  if (departmentId) {
    const department = await db.department.findFirst({
      where: { id: departmentId, isActive: true },
      select: { id: true },
    });
    if (!department) throw badRequest("Choose an active department.");
  }

  const password = temporaryPassword();
  const passwordHash = await hashPassword(password);
  const userId = randomUUID();

  try {
    await db.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: userId,
          name: input.name,
          email: input.email,
          role: input.role,
          mustChangePassword: true, // the admin knows this password
          // The same "credential" row Better Auth writes at sign-up.
          accounts: { create: { id: randomUUID(), accountId: userId, providerId: "credential", password: passwordHash } },
          departments: departmentId ? { create: { departmentId } } : undefined,
        },
      });
      await tx.auditLog.create({
        data: {
          performedById: admin.id,
          action: "user.staff.create",
          entityType: "User",
          entityId: userId,
          metadata: { role: input.role, email: input.email, name: input.name, departmentId },
        },
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw badRequest("An account with this email already exists.");
    }
    throw error;
  }

  return { userId, email: input.email, temporaryPassword: password };
}

/**
 * Someone new takes over a position's account (Decision A2). In ONE
 * transaction: a new password, every existing session ended, and an audit
 * entry saying who takes over.
 *
 * Ending the sessions matters as much as the password: a new password only
 * stops new sign-ins, while a browser that is already signed in would stay in.
 */
export async function handOverAccount(admin: CurrentUser, rawInput: HandOverInput) {
  assertCanManageUsers(admin);
  const parsed = handOverSchema.safeParse(rawInput);
  if (!parsed.success) throw validationError(parsed.error);
  const { userId, note } = parsed.data;
  // Decision A3: admins never do this to their own account.
  if (userId === admin.id) throw badRequest("Another admin has to hand over your account.");
  await enforceRateLimit("staffAccount", admin.id);

  // Staff only: an admin has no business resetting a citizen's password here.
  const target = await db.user.findFirst({
    where: { id: userId, role: { in: [Role.OFFICIAL, Role.ADMIN] } },
    select: { id: true, email: true },
  });
  if (!target) throw notFound("Account not found.");

  const password = temporaryPassword();
  const passwordHash = await hashPassword(password);

  await db.$transaction(async (tx) => {
    const { count } = await tx.account.updateMany({
      where: { userId: target.id, providerId: "credential" },
      data: { password: passwordHash },
    });
    if (count === 0) throw badRequest("This account doesn't sign in with a password.");

    await tx.user.update({ where: { id: target.id }, data: { mustChangePassword: true } });
    const { count: sessionsEnded } = await tx.session.deleteMany({ where: { userId: target.id } });
    await tx.auditLog.create({
      data: {
        performedById: admin.id,
        action: "user.staff.hand_over",
        entityType: "User",
        entityId: target.id,
        metadata: { note, sessionsEnded },
      },
    });
  });

  return { email: target.email, temporaryPassword: password };
}

/** Every official and admin account, for the Users page. Never includes password data. */
export function listStaff(admin: CurrentUser) {
  assertCanManageUsers(admin);
  return db.user.findMany({
    where: { role: { in: [Role.OFFICIAL, Role.ADMIN] } },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      mustChangePassword: true,
      departments: {
        select: { department: { select: { name: true, jurisdiction: { select: { name: true } } } } },
      },
    },
  });
}

/** Departments an official can be given, grouped by authority. */
export function listAssignableDepartments(admin: CurrentUser) {
  assertCanManageUsers(admin);
  return db.department.findMany({
    where: { isActive: true },
    orderBy: [{ jurisdiction: { name: "asc" } }, { name: "asc" }],
    select: { id: true, name: true, jurisdiction: { select: { name: true } } },
  });
}
