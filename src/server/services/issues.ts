import "server-only";
import { IssueImageType, IssueStatus } from "@/generated/prisma/enums";
import { normalizeCity } from "@/lib/issues/format";
import { createIssueSchema, type CreateIssueInput } from "@/lib/validations/issue";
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
export async function createIssue(reporter: CurrentUser, rawInput: CreateIssueInput) {
  const parsed = createIssueSchema.safeParse(rawInput);
  if (!parsed.success) throw validationError(parsed.error);
  const input = parsed.data;

  await enforceRateLimit("issueCreate", reporter.id);

  const uploads = input.imageTokens.map((token) => verifyUploadToken(token, reporter.id));
  if (uploads.some((upload) => upload === null)) {
    throw badRequest("One of your photos has expired or is invalid. Remove it and add it again.");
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
          create: { previousStatus: null, newStatus: IssueStatus.PENDING_VERIFICATION, updatedById: reporter.id },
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

/** The signed-in user's own reports, newest first. */
export function listIssuesByReporter(reporterId: string) {
  return db.roadIssue.findMany({
    where: { createdById: reporterId, deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: {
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
    },
  });
}
