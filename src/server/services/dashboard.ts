import "server-only";
import { IssueStatus } from "@/generated/prisma/enums";
import { ACTIVE_STATUSES } from "@/lib/issues/engagement";
import { db } from "@/server/db";

/** The numbers on a citizen's dashboard: their own reports only. */
export async function getMyReportStats(userId: string) {
  const mine = { createdById: userId, deletedAt: null };

  const [total, waiting, active, resolved, rejected] = await Promise.all([
    db.roadIssue.count({ where: mine }),
    db.roadIssue.count({ where: {...mine, status: IssueStatus.PENDING_VERIFICATION}}),
    db.roadIssue.count({ where: {...mine, status: {in : ACTIVE_STATUSES}}}),
    db.roadIssue.count({ where: {...mine, status: IssueStatus.RESOLVED}}),
    db.roadIssue.count({ where: {...mine, status: IssueStatus.REJECTED}}),

  ]);

  return { total, waiting, active, resolved, rejected };
}