import "server-only";
import { db } from "@/server/db";

export function listAuditLog(take = 50) {
  return db.auditLog.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
    select: {
      id: true,
      action: true,
      entityType: true,
      createdAt: true,
      performedBy: { select: { name: true } },
    },
  });
}
