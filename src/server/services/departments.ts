import "server-only";
import { hasPermission } from "@/lib/auth/permissions";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { badRequest, forbidden, notFound } from "@/server/errors";

/** Every department with its authority and how much depends on it. */
export function listDepartments() {
  return db.department.findMany({
    orderBy: [{ jurisdiction: { name: "asc" } }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      isActive: true,
      jurisdiction: true,
      _count: { select: { members: true, assignedIssues: true } },
    },
  });
}

/**
 * Turns a department off or on (Decision A5: never deleted, so the history
 * keeps its name). An inactive one can't be given to new accounts or
 * reports; reports it is already working on can still be finished.
 *
 * Refuses to turn off an authority's LAST active department: every verified
 * report needs one (Decision R), so all of its reports would get stuck.
 */
export async function setDepartmentActive(admin: CurrentUser, departmentId: string, isActive: boolean): Promise<void> {
  if (!hasPermission(admin.role, "departments:manage")) throw forbidden();

  const department = await db.department.findUnique({
    where: { id: departmentId },
    select: { name: true, jurisdictionId: true },
  });
  if (!department) throw notFound("Department not found.");

  if (!isActive) {
    const others = await db.department.count({
      where: { jurisdictionId: department.jurisdictionId, isActive: true, id: { not: departmentId } },
    });
    if (others === 0) throw badRequest("This is the authority's only active department, so it can't be turned off.");
  }

  await db.$transaction(async (tx) => {
    const { count } = await tx.department.updateMany({
      where: { id: departmentId, isActive: !isActive },
      data: { isActive },
    });
    if (count === 0) return; // already in that state (a double-click): nothing to record

    await tx.auditLog.create({
      data: {
        performedById: admin.id,
        action: isActive ? "department.activate" : "department.deactivate",
        entityType: "Department",
        entityId: departmentId,
        metadata: { name: department.name },
      },
    });
  });
}
