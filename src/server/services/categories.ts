import "server-only";
import { db } from "@/server/db";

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