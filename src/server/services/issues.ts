import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { IssueImageType, IssueStatus, type Priority } from "@/generated/prisma/enums";
import { hasPermission } from "@/lib/auth/permissions";
import { ACTIVE_STATUSES } from "@/lib/issues/engagement";
import { MAP_PIN_LIMIT, type MapBounds } from "@/lib/validations/map";
import { normalizeCity } from "@/lib/issues/format";
import {
  DEFAULT_PUBLIC_STATUSES,
  EXPLORE_PAGE_SIZE,
  PUBLIC_FILTER_STATUSES,
  type ExploreQuery,
} from "@/lib/validations/explore";
import {
  createIssueSchema,
  type CreateIssueInput,
} from "@/lib/validations/issue";
import type { CurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { badRequest, validationError } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";
import { verifyUploadToken } from "@/server/uploads/upload-token";

/**
 * Creates a road issue reported by `reporter`.
 *
 * Business rules enforced here (whatever the entry point):
 *  - input re-validated with the shared Zod schema
 *  - every photo must be a validated upload owned by the reporter (signed token)
 *  - the category must exist and be active
 *  - reports are rate-limited per user
 *  - the issue, its photos, the first timeline entry and the reporter's
 *    follow are written in ONE transaction (all or nothing)
 *
 * Callers are responsible for checking the reporter may create issues.
 */
export async function createIssue(
  reporter: CurrentUser,
  rawInput: CreateIssueInput,
) {
  const parsed = createIssueSchema.safeParse(rawInput);
  if (!parsed.success) throw validationError(parsed.error);
  const input = parsed.data;

  await enforceRateLimit("issueCreate", reporter.id);

  const uploads = input.imageTokens.map((token) =>
    verifyUploadToken(token, reporter.id),
  );
  if (uploads.some((upload) => upload === null)) {
    throw badRequest(
      "One of your photos has expired or is invalid. Remove it and add it again.",
    );
  }
  const images = [...new Map(uploads.map((u) => [u!.publicId, u!])).values()];

  const category = await db.issueCategory.findFirst({
    where: { id: input.categoryId, isActive: true },
    select: { id: true },
  });
  if (!category) throw badRequest("Choose a valid category.");

  // Route the report to the authority responsible for this city, if one has joined.
  const jurisdiction = await db.jurisdiction.findFirst({
    where: { city: normalizeCity(input.city) },
    select: { id: true },
  });

  return db.$transaction(async (tx) => {
    const issue = await tx.roadIssue.create({
      data: {
        title: input.title,
        description: input.description,
        remarks: input.remarks,
        categoryId: category.id,
        latitude: input.latitude,
        longitude: input.longitude,
        address: input.address,
        landmark: input.landmark,
        locality: input.locality,
        city: input.city,
        createdById: reporter.id,
        jurisdictionId: jurisdiction?.id,
        status: IssueStatus.PENDING_VERIFICATION,
        images: {
          create: images.map((image) => ({
            imageUrl: image.url,
            imagePublicId: image.publicId,
            imageType: IssueImageType.REPORT,
            width: image.width,
            height: image.height,
            bytes: image.bytes,
            uploadedById: reporter.id,
          })),
        },
        // First entry of the status timeline: "Report submitted".
        updates: {
          create: {
            previousStatus: null,
            newStatus: IssueStatus.PENDING_VERIFICATION,
            updatedById: reporter.id,
          },
        },
        // Reporters automatically follow their own issue (for notifications).
        followers: { create: { userId: reporter.id } },
      },
      select: { id: true, referenceNumber: true },
    });
    return issue;
  });
}

/** Active categories for the report form, in display order. */
export function listActiveCategories() {
  return db.issueCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, name: true, description: true, icon: true },
  });
}

/**
 * Categories for the Explore filter: the active ones, plus hidden ones that
 * older reports still use, so those reports can still be found.
 */
export function listFilterCategories() {
  return db.issueCategory.findMany({
    where: { OR: [{ isActive: true }, { issues: { some: {} } }] },
    orderBy: { sortOrder: "asc" },
    select: { slug: true, name: true },
  });
}

/**
 * Fields a list card needs (IssueListItem). Shared by every issue list so
 * they all fetch exactly the same shape, and nothing more.
 */
export const issueListSelect = {
  id: true,
  referenceNumber: true,
  title: true,
  status: true,
  priority: true,
  address: true,
  locality: true,
  city: true,
  upvoteCount: true,
  commentCount: true,
  createdAt: true,
  category: { select: { name: true, icon: true } },
  images: {
    where: { imageType: IssueImageType.REPORT },
    orderBy: { createdAt: "asc" },
    take: 1,
    select: { imageUrl: true },
  },
} satisfies Prisma.RoadIssueSelect;

/** Cities with a participating authority, for the Explore city filter. */
export async function listJurisdictionCities() {
  const rows = await db.jurisdiction.findMany({ orderBy: { city: "asc" }, select: { city: true } });
  // Stored lowercase for matching ("pune"); shown capitalised ("Pune").
  return rows.map(({ city }) => city.charAt(0).toUpperCase() + city.slice(1));
}

/** The signed-in user's own reports, newest first. */
export function listIssuesByReporter(reporterId: string) {
  return db.roadIssue.findMany({
    where: { createdById: reporterId, deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: issueListSelect,
  });
}

/** How each Explore sort option orders the rows. */
function exploreOrderBy(
  sort: ExploreQuery["sort"],
): Prisma.RoadIssueOrderByWithRelationInput[] {
  switch (sort) {
    case "oldest":
      return [{ createdAt: "asc" }, { id: "asc" }];

    case "most-upvoted":
      return [{ upvoteCount: "desc" }, { createdAt: "desc" }, { id: "desc" }];
    default: // "newest"
      return [{ createdAt: "desc" }, { id: "desc" }];
  }
}

/**
 * Public Explore list: filters, search, sort and one page of results.
 *
 * Visibility rules are enforced HERE, not in the UI, because anyone can
 * edit the URL: soft-deleted issues are never returned, and unverified
 * (PENDING_VERIFICATION) reports are never public.
 */
export async function listPublicIssues(query: ExploreQuery) {
  const where: Prisma.RoadIssueWhereInput = {
    deletedAt: null,
    status:
      query.status && PUBLIC_FILTER_STATUSES.includes(query.status)
        ? query.status
        : { in: DEFAULT_PUBLIC_STATUSES },
  };

  if (query.category) where.category = { slug: query.category };
  if (query.city) where.city = { equals: query.city, mode: "insensitive" };
  if (query.q) {
    // Case-insensitive "contains" in any of these text fields (SQL: ILIKE '%q%').
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { description: { contains: query.q, mode: "insensitive" } },
      { locality: { contains: query.q, mode: "insensitive" } },
      { address: { contains: query.q, mode: "insensitive" } },
      { city: { contains: query.q, mode: "insensitive" } },
    ];
  }

  // Two queries, same filters: one page of rows + the total (for "Page 2 of 7").
  const [issues, total] = await db.$transaction([
    db.roadIssue.findMany({
      where,
      orderBy: exploreOrderBy(query.sort),
      skip: (query.page - 1) * EXPLORE_PAGE_SIZE,
      take: EXPLORE_PAGE_SIZE,
      select: issueListSelect,
    }),
    db.roadIssue.count({ where }),
  ]);

  return {
    issues,
    total,
    page: query.page,
    pageCount: Math.max(1, Math.ceil(total / EXPLORE_PAGE_SIZE)),
  };
}

/**
 * Everything the issue detail page shows. Deliberately NO reporter or
 * official names/emails (Decision C): the timeline only knows each
 * updater's role. `createdById` is fetched for the access check only and
 * removed before the data leaves this service.
 */
const issueDetailSelect = {
  id: true,
  referenceNumber: true,
  title: true,
  description: true,
  remarks: true,
  status: true,
  priority: true,
  rejectionReason: true,
  latitude: true,
  longitude: true,
  address: true,
  landmark: true,
  locality: true,
  city: true,
  upvoteCount: true,
  commentCount: true,
  createdAt: true,
  resolvedAt: true,
  createdById: true,
  category: { select: { name: true, icon: true } },
  jurisdiction: { select: { id: true, name: true } },
  assignedDepartment: { select: { name: true } },
  images: {
    where: { imageType: IssueImageType.REPORT },
    orderBy: { createdAt: "asc" },
    select: { id: true, imageUrl: true, width: true, height: true },
  },
  updates: {
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      previousStatus: true,
      newStatus: true,
      remarks: true,
      rejectionReason: true,
      createdAt: true,
      updatedBy: { select: { role: true } },
    },
  },
} satisfies Prisma.RoadIssueSelect;

/**
 * Who may open an issue's detail page (Decisions A + D):
 *  - public statuses (incl. REJECTED): everyone, signed in or not
 *  - PENDING_VERIFICATION: only the reporter, admins, and officials of the
 *    issue's jurisdiction. Everyone else gets "not found", exactly as if
 *    the issue didn't exist, so its existence is never revealed.
 */
async function canViewIssue(
  issue: { status: IssueStatus; createdById: string; jurisdiction: { id: string } | null },
  viewer: CurrentUser | null,
): Promise<boolean> {
  if (PUBLIC_FILTER_STATUSES.includes(issue.status)) return true;
  if (!viewer) return false;
  if (issue.createdById === viewer.id) return true;
  return canReviewIssue(issue, viewer);
}

/**
 * Whether `viewer` reviews issues in this issue's area: admins everywhere,
 * officials only in their own jurisdiction. Used for access to pending
 * reports and to mark official comments.
 */
export async function canReviewIssue(
  issue: { jurisdiction: { id: string } | null },
  viewer: CurrentUser,
): Promise<boolean> {
  if (hasPermission(viewer.role, "issue:review-any-jurisdiction")) return true;
  if (!hasPermission(viewer.role, "issue:review") || !issue.jurisdiction) return false;

  // Row-level rule: the official must belong to a department of THIS jurisdiction.
  const membership = await db.departmentMember.findFirst({
    where: { userId: viewer.id, department: { jurisdictionId: issue.jurisdiction.id } },
    select: { id: true },
  });
  return membership !== null;
}

/**
 * One issue for its detail page, or null when it doesn't exist, is
 * soft-deleted, or `viewer` may not see it. Callers show "not found" for
 * null and never need to know which of those it was.
 */
export async function getIssueForViewer(id: string, viewer: CurrentUser | null) {
  const issue = await db.roadIssue.findFirst({
    where: { id, deletedAt: null },
    select: issueDetailSelect,
  });
  if (!issue || !(await canViewIssue(issue, viewer))) return null;

  const { createdById, ...publicIssue } = issue;
  return { issue: publicIssue, isReporter: viewer?.id === createdById };
}

export type IssueDetail = NonNullable<Awaited<ReturnType<typeof getIssueForViewer>>>["issue"];

/** What the map needs per report: enough for a pin and its small card. */
export type MapPin = {
  id: string;
  referenceNumber: number;
  title: string;
  latitude: number;
  longitude: number;
  status: IssueStatus;
  priority: Priority | null;
};

/**
 * Reports inside a map's visible area. Only ACTIVE_STATUSES (Decision M1):
 * problems still on the road, so never pending ones and no resolved ones.
 *
 * Never returns more than MAP_PIN_LIMIT, even for the whole world. The most
 * urgent come first, so if some are left out it's the least urgent, and
 * `truncated` lets the page ask the user to zoom in.
 */
export async function listMapIssues(bounds: MapBounds): Promise<{ pins: MapPin[]; truncated: boolean }> {
  const pins = await db.roadIssue.findMany({
    where: {
      deletedAt: null,
      status: { in: ACTIVE_STATUSES },
      latitude: { gte: bounds.south, lte: bounds.north },
      longitude: { gte: bounds.west, lte: bounds.east },
    },
    orderBy: [{ priority: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }, { id: "asc" }],
    take: MAP_PIN_LIMIT + 1, // one extra tells us whether there are more
    select: {
      id: true,
      referenceNumber: true,
      title: true,
      latitude: true,
      longitude: true,
      status: true,
      priority: true,
    },
  });
  return { pins: pins.slice(0, MAP_PIN_LIMIT), truncated: pins.length > MAP_PIN_LIMIT };
}
