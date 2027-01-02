import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { isDeletedAccount } from "@/lib/auth/deleted-account";
import { IssueStatus, Priority, RejectionReason } from "@/generated/prisma/enums";
import { hasPermission } from "@/lib/auth/permissions";
import { ACTIVE_STATUSES } from "@/lib/issues/engagement";
import { canTransition } from "@/lib/issues/workflow";
import { ADMIN_ISSUES_PAGE_SIZE, type AdminIssuesQuery } from "@/lib/validations/admin-issues";
import { changeStatusSchema, type ChangeStatusInput } from "@/lib/validations/review";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { formatReference } from "@/lib/issues/format";
import { badRequest, conflict, notFound, validationError } from "@/server/errors";
import { statusChangeText } from "@/server/notifications/messages";
import { canReviewIssue, getIssueForViewer, issueListSelect } from "@/server/services/issues";
import { notifyFollowers } from "@/server/services/notifications";

const STALE_MESSAGE = "This report changed since you opened it. Reload the page to see the latest status.";

/**
 * An official (or admin) moves a report to a new status.
 *
 * Rules, enforced here whatever the entry point:
 *  - only reviewers responsible for the report's area (canReviewIssue)
 *  - only moves allowed by the workflow (Decision P, workflow.ts)
 *  - REJECTED needs a rejection reason (project brief)
 *  - VERIFIED needs a priority (Decision Q)
 *  - UNDER_PROCESS needs a department of the same jurisdiction (Decision R)
 *  - if the report changed since the official loaded it → refused (Decision S)
 *  - everything is written in ONE transaction: the status, a timeline entry
 *    (IssueUpdate), priority/assignment history when they change, an
 *    audit-log entry, and a notification for every follower except the
 *    reviewer (Decisions U, V, X). History rows are only ever added, never edited.
 *
 * Callers must check the user has "issue:review".
 */
export async function changeIssueStatus(reviewer: CurrentUser, rawInput: ChangeStatusInput) {
  const parsed = changeStatusSchema.safeParse(rawInput);
  if (!parsed.success) throw validationError(parsed.error);
  const input = parsed.data;

  const issue = await db.roadIssue.findFirst({
    where: { id: input.issueId, deletedAt: null },
    select: {
      id: true,
      referenceNumber: true,
      status: true,
      priority: true,
      assignedDepartmentId: true,
      jurisdiction: { select: { id: true, name: true } },
    },
  });
  // Not responsible for this area looks the same as "doesn't exist".
  if (!issue || !(await canReviewIssue(issue, reviewer))) throw notFound("Report not found.");

  // Decision S, first check: the page the official is looking at is out of date.
  if (issue.status !== input.from) throw conflict(STALE_MESSAGE);
  // Decision P.
  if (!canTransition(input.from, input.to)) throw badRequest("That status change isn't allowed.");

  const rejectionReason = input.to === IssueStatus.REJECTED ? input.rejectionReason : undefined;
  if (input.to === IssueStatus.REJECTED) {
    if (!rejectionReason) throw badRequest("Choose why this report is rejected.");
    if (rejectionReason === RejectionReason.OTHER && !input.remarks) {
      throw badRequest("Explain the reason in the remarks.");
    }
  }

  // Decision Q: a verified report always has a priority.
  const newPriority: Priority | null =
    input.to === IssueStatus.VERIFIED ? (input.priority ?? null) : issue.priority;
  if (input.to === IssueStatus.VERIFIED && !newPriority) throw badRequest("Choose a priority before verifying.");

  // Decision R: someone must be responsible once work is being processed.
  let newDepartmentId = issue.assignedDepartmentId;
  const chosenDepartmentId = input.departmentId ?? issue.assignedDepartmentId;
  if (input.to === IssueStatus.UNDER_PROCESS && chosenDepartmentId) {
    const department = await db.department.findFirst({
      // Must still be active, even if this (reopened) report had it before (Decision A5).
      where: { id: chosenDepartmentId, jurisdictionId: issue.jurisdiction?.id ?? "-", isActive: true },
      select: { id: true },
    });
    if (!department) throw badRequest("Choose an active department of this report's authority.");
    newDepartmentId = department.id;
  }
  if (input.to === IssueStatus.UNDER_PROCESS && !newDepartmentId) {
    throw badRequest("Assign a department before processing this report.");
  }

  const now = new Date();
  const departmentName = newDepartmentId
    ? ((await db.department.findUnique({ where: { id: newDepartmentId }, select: { name: true } }))?.name ?? null)
    : null;

  await db.$transaction(async (tx) => {
    // Decision S, second check (the real guard): "update ONLY IF the status
    // is still what the official saw". Two officials clicking at the same
    // moment → only one update matches; the other gets count = 0.
    // This is called optimistic concurrency control (compare-and-set).
    const { count } = await tx.roadIssue.updateMany({
      where: { id: issue.id, status: input.from },
      data: {
        status: input.to,
        priority: newPriority,
        assignedDepartmentId: newDepartmentId,
        rejectionReason: rejectionReason ?? undefined,
        // Resolved: remember when. Reopened: it's no longer resolved.
        resolvedAt:
          input.to === IssueStatus.RESOLVED ? now : input.to === IssueStatus.REOPENED ? null : undefined,
      },
    });
    if (count === 0) throw conflict(STALE_MESSAGE); // rolls back the whole transaction

    await tx.issueUpdate.create({
      data: {
        issueId: issue.id,
        previousStatus: input.from,
        newStatus: input.to,
        remarks: input.remarks,
        rejectionReason,
        updatedById: reviewer.id,
        createdAt: now,
      },
    });

    if (newPriority !== issue.priority) {
      await tx.priorityChange.create({
        data: {
          issueId: issue.id,
          previousPriority: issue.priority,
          newPriority,
          changedById: reviewer.id,
          createdAt: now,
        },
      });
    }

    if (newDepartmentId && newDepartmentId !== issue.assignedDepartmentId) {
      await tx.issueAssignment.create({
        data: { issueId: issue.id, departmentId: newDepartmentId, assignedById: reviewer.id, assignedAt: now },
      });
    }

    await tx.auditLog.create({
      data: {
        performedById: reviewer.id,
        action: `issue.status.${input.to.toLowerCase()}`,
        entityType: "RoadIssue",
        entityId: issue.id,
        metadata: { from: input.from, to: input.to, priority: newPriority, departmentId: newDepartmentId },
      },
    });

    // Tell the followers (Decision U), in the same transaction (Decision X).
    await notifyFollowers(tx, {
      issueId: issue.id,
      actorId: reviewer.id,
      type: "STATUS_CHANGED",
      ...statusChangeText({
        reference: formatReference(issue.referenceNumber),
        to: input.to,
        authorityName: issue.jurisdiction?.name ?? null,
        departmentName,
        priority: newPriority,
        rejectionReason: rejectionReason ?? null,
      }),
    });
  });

  return { status: input.to };
}

/**
 * One report for the official review page, or null when the reviewer isn't
 * responsible for its area. Adds what only reviewers see: who reported it
 * (Decision C: hidden from the public, visible to officials) and the
 * departments it can be assigned to.
 */
export async function getIssueForReview(issueId: string, reviewer: CurrentUser) {
  const found = await getIssueForViewer(issueId, reviewer);
  if (!found || !(await canReviewIssue(found.issue, reviewer))) return null;

  const [reporter, departments] = await Promise.all([
    db.roadIssue.findUniqueOrThrow({
      where: { id: issueId },
      select: { createdBy: { select: { name: true, email: true } }, assignedDepartmentId: true },
    }),
    found.issue.jurisdiction
      ? db.department.findMany({
          where: { jurisdictionId: found.issue.jurisdiction.id, isActive: true },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        })
      : [],
  ]);

  return {
    issue: found.issue,
    // On the demo site ANYONE can be the official, so visitors who registered
    // with a real address stay hidden (Decision C trusts officials, not strangers).
    reporter:
      env.DEMO_MODE && !reporter.createdBy.email.endsWith("@civix.dev")
        ? { name: "A demo visitor", email: "Hidden on the demo site" }
        : isDeletedAccount(reporter.createdBy.email)
          ? { name: reporter.createdBy.name, email: "Deleted their account" }
          : reporter.createdBy,
    assignedDepartmentId: reporter.assignedDepartmentId,
    departments,
  };
}

export const REVIEW_PAGE_SIZE = 20;

/**
 * The row-level rule as a database filter: which reports this reviewer is
 * responsible for. Admins: everywhere. Officials: only the jurisdictions of
 * the departments they belong to. An official with no department sees
 * nothing (an empty `in` list matches no rows).
 *
 * Every reviewer list MUST start from this, so an official can never list
 * another city's reports, whatever the URL says.
 */
export async function reviewScope(reviewer: CurrentUser): Promise<Prisma.RoadIssueWhereInput> {
  if (hasPermission(reviewer.role, "issue:review-any-jurisdiction")) return { deletedAt: null };

  const memberships = await db.departmentMember.findMany({
    where: { userId: reviewer.id },
    select: { department: { select: { jurisdictionId: true } } },
  });
  const jurisdictionIds = [...new Set(memberships.map((m) => m.department.jurisdictionId))];
  return { deletedAt: null, jurisdictionId: { in: jurisdictionIds } };
}

/**
 * Reports waiting for verification in the reviewer's area, OLDEST first:
 * first come, first served, so no report waits forever at the bottom.
 */
export async function listVerificationQueue(reviewer: CurrentUser, page: number) {
  const where: Prisma.RoadIssueWhereInput = {
    ...(await reviewScope(reviewer)),
    status: IssueStatus.PENDING_VERIFICATION,
  };

  const [issues, total] = await db.$transaction([
    db.roadIssue.findMany({
      where,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip: (page - 1) * REVIEW_PAGE_SIZE,
      take: REVIEW_PAGE_SIZE,
      select: issueListSelect,
    }),
    db.roadIssue.count({ where }),
  ]);

  return { issues, total, page, pageCount: Math.max(1, Math.ceil(total / REVIEW_PAGE_SIZE)) };
}

/** How each "All reports" sort orders the rows. */
function adminIssuesOrderBy(sort: AdminIssuesQuery["sort"]): Prisma.RoadIssueOrderByWithRelationInput[] {
  switch (sort) {
    case "newest":
      return [{ createdAt: "desc" }, { id: "desc" }];
    case "oldest":
      return [{ createdAt: "asc" }, { id: "asc" }];
    default:
      // "urgent" (Decision T): Red → Yellow → Green → not assessed, oldest first
      // inside each. Priority is a Postgres enum, which sorts in the order it
      // was declared (RED, YELLOW, GREEN); NULLs go last.
      return [{ priority: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }, { id: "asc" }];
  }
}

/**
 * Every report in the reviewer's area, any status (pending and rejected
 * included), with search, status/priority filters, sort and pagination.
 * Starts from reviewScope(): an official can never list another area.
 */
export async function listIssuesForReview(reviewer: CurrentUser, query: AdminIssuesQuery) {
  const where: Prisma.RoadIssueWhereInput = { ...(await reviewScope(reviewer)) };

  if (query.status) where.status = query.status;
  if (query.priority) where.priority = query.priority === "NONE" ? null : query.priority;
  if (query.q) {
    // Officials often have a reference number: "CVX-00031", "cvx31" or "31".
    const reference = /^(?:cvx-?)?0*(\d{1,9})$/i.exec(query.q)?.[1];
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { description: { contains: query.q, mode: "insensitive" } },
      { locality: { contains: query.q, mode: "insensitive" } },
      { address: { contains: query.q, mode: "insensitive" } },
      ...(reference ? [{ referenceNumber: Number(reference) }] : []),
    ];
  }

  const [issues, total] = await db.$transaction([
    db.roadIssue.findMany({
      where,
      orderBy: adminIssuesOrderBy(query.sort),
      skip: (query.page - 1) * ADMIN_ISSUES_PAGE_SIZE,
      take: ADMIN_ISSUES_PAGE_SIZE,
      select: issueListSelect,
    }),
    db.roadIssue.count({ where }),
  ]);

  return {
    issues,
    total,
    page: query.page,
    pageCount: Math.max(1, Math.ceil(total / ADMIN_ISSUES_PAGE_SIZE)),
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The numbers on the official overview, for the reviewer's area only.
 * The database does the counting (groupBy / count) and sends back numbers,
 * never the rows themselves. Each number matches what the list it links to
 * shows, so a card never says "4" while its list shows 7.
 */
export async function getReviewOverview(reviewer: CurrentUser) {
  const scope = await reviewScope(reviewer);
  const since = new Date(Date.now() - 30 * DAY_MS);

  const [byStatus, redTotal, redOpen, resolvedRecently, oldestPending] = await Promise.all([
    db.roadIssue.groupBy({ by: ["status"], where: scope, _count: { _all: true } }),
    db.roadIssue.count({ where: { ...scope, priority: Priority.RED } }),
    db.roadIssue.count({ where: { ...scope, priority: Priority.RED, status: { in: ACTIVE_STATUSES } } }),
    db.roadIssue.count({ where: { ...scope, status: IssueStatus.RESOLVED, resolvedAt: { gte: since } } }),
    db.roadIssue.findFirst({
      where: { ...scope, status: IssueStatus.PENDING_VERIFICATION },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
  ]);

  // [{ status: "VERIFIED", _count: { _all: 4 } }, …] → { VERIFIED: 4, … }, 0 when missing.
  const countFor = (status: IssueStatus) => byStatus.find((row) => row.status === status)?._count._all ?? 0;

  return {
    pending: countFor(IssueStatus.PENDING_VERIFICATION),
    oldestPendingDays: oldestPending ? Math.floor((Date.now() - oldestPending.createdAt.getTime()) / DAY_MS) : null,
    redTotal,
    redOpen,
    underProcess: countFor(IssueStatus.UNDER_PROCESS),
    workInProgress: countFor(IssueStatus.WORK_IN_PROGRESS),
    resolved: countFor(IssueStatus.RESOLVED),
    resolvedRecently,
  };
}
