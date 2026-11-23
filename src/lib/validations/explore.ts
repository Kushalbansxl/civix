import { z } from "zod";
import { IssueStatus } from "@/generated/prisma/enums";

export const EXPLORE_PAGE_SIZE = 20;
export const EXPLORE_SORTS = ["newest", "oldest", "most-upvoted"] as const;

/** Statuses anyone can see on Explore when no status filter is chosen. */
export const DEFAULT_PUBLIC_STATUSES: IssueStatus[] = [
  IssueStatus.VERIFIED,
  IssueStatus.UNDER_PROCESS,
  IssueStatus.WORK_IN_PROGRESS,
  IssueStatus.RESOLVED,
  IssueStatus.REOPENED,
];

/**
 * Statuses the public may filter by: REJECTED only when asked for,
 * PENDING_VERIFICATION never. Used by the filter dropdown AND enforced by
 * the server query, so the two can never disagree.
 */
export const PUBLIC_FILTER_STATUSES: IssueStatus[] = [...DEFAULT_PUBLIC_STATUSES, IssueStatus.REJECTED];

/**
 * Filters for /explore, read from the URL (?q=&status=&category=&city=&sort=&page=).
 * The URL is user input: invalid values fall back to defaults instead of erroring.
 */
export const exploreQuerySchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  status: z.enum(IssueStatus).optional().catch(undefined),
  category: z.string().trim().max(50).optional().catch(undefined),
  city: z.string().trim().max(120).optional().catch(undefined),
  sort: z.enum(EXPLORE_SORTS).catch("newest"),
  page: z.coerce.number().int().min(1).catch(1),
});

export type ExploreQuery = z.infer<typeof exploreQuerySchema>;
