import { z } from "zod";
import { IssueStatus, Priority } from "@/generated/prisma/enums";

export const ADMIN_ISSUES_PAGE_SIZE = 20;
export const ADMIN_ISSUE_SORTS = ["urgent", "oldest", "newest"] as const;

/** Filters for /admin/issues, read from the URL. Invalid values fall back instead of erroring. */
export const adminIssuesQuerySchema = z.object({
  
  q: z.string().trim().max(100).optional().catch(undefined),
  status: z.enum(IssueStatus).optional().catch(undefined),
  priority: z.enum([...Object.values(Priority), "NONE"]).optional().catch(undefined),
  sort: z.enum(ADMIN_ISSUE_SORTS).catch("urgent"),
  page: z.coerce.number().int().min(1).catch(1)

});

export type AdminIssuesQuery = z.infer<typeof adminIssuesQuerySchema>;