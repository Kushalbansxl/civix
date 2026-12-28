import "server-only";
import { hasPermission } from "@/lib/auth/permissions";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { badRequest, forbidden, notFound } from "@/server/errors";

/** Every category in report-form order, with how many reports use it. */
export function listCategories() {
  return db.issueCategory.findMany({
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      icon: true,
      isActive:true,
      _count: { select: { issues: true} },
    },
  });
}

/**
 * Hides a category from the report form, or shows it again. Reports that
 * already use it keep it and don't change.
 *
 * Refuses to hide the LAST active one: a report needs a category, so nobody
 * could report anything.
 */
export async function setCategoryActive(admin: CurrentUser, categoryId: string, isActive: boolean): Promise<void> {
  if (!hasPermission(admin.role, "categories:manage")) throw forbidden();

  const category = await db.issueCategory.findUnique({ where: { id: categoryId }, select: { name: true } });
  if (!category) throw notFound("Category not found.");

  if (!isActive) {
    const others = await db.issueCategory.count({ where: { isActive: true, id: { not: categoryId } } });
    if (others === 0) throw badRequest("This is the only active category, so it can't be turned off.");
  }

  await db.$transaction(async (tx) => {
    const { count } = await tx.issueCategory.updateMany({
      where: { id: categoryId, isActive: !isActive },
      data: { isActive },
    });
    if (count === 0) return; // already in that state (a double-click): nothing to record

    await tx.auditLog.create({
      data: {
        performedById: admin.id,
        action: isActive ? "category.activate" : "category.deactivate",
        entityType: "IssueCategory",
        entityId: categoryId,
        metadata: { name: category.name },
      },
    });
  });
}
