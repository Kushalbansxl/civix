import "server-only";
import { hasPermission } from "@/lib/auth/permissions";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { conflict, forbidden, notFound } from "@/server/errors";

/** Gives a report without an authority to one. Admins only. */
export async function assignJurisdiction(
  admin: CurrentUser,
  issueId: string,
  jurisdictionId: string,
): Promise<void> {
  // Only admins may review reports everywhere.
  if (!hasPermission(admin.role, "issue:review-any-jurisdiction"))
    throw forbidden();

  const jurisdiction = await db.jurisdiction.findUnique({
    where: { id: jurisdictionId },
    select: { name: true },
  });
  if (!jurisdiction) throw notFound("Authority not found.");

  await db.$transaction(async (tx) => {
    const { count } = await tx.roadIssue.updateMany({
      where: { id: issueId, jurisdictionId: null, deletedAt: null },
      data: { jurisdictionId },
    });
    if (count === 0)
      throw conflict("This report already has an authority. Reload the page.");

    await tx.auditLog.create({
      data: {
        performedById: admin.id,
        action: "issue.jurisdiction.assign",
        entityType: "RoadIssue",
        entityId: issueId,
        metadata: { authority: jurisdiction.name },
      },
    });
  });
}

/** Every authority, for choosing one. */
export function listJurisdictions() {
  return db.jurisdiction.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
}
