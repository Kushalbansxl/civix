import { z } from "zod";
import { IssueStatus, Priority, RejectionReason } from "@/generated/prisma/enums";

export const REVIEW_REMARKS_MAX = 1000;

/**
 * An official changing a report's status. Shared by the review form and the
 * server. Which extra fields are REQUIRED depends on the target status
 * (rejection reason, priority, department); the review service checks that.
 */
export const changeStatusSchema = z.object({
  issueId: z.string().min(1).max(50),
  /** The status the official SAW when they opened the page (Decision S). */
  from: z.enum(IssueStatus),
  to: z.enum(IssueStatus),
  remarks: z
    .string()
    .trim()
    .max(REVIEW_REMARKS_MAX, `Remarks can be at most ${REVIEW_REMARKS_MAX} characters`)
    .optional()
    .transform((value) => (value ? value : undefined)),
  rejectionReason: z.enum(RejectionReason).optional(),
  priority: z.enum(Priority).optional(),
  departmentId: z.string().min(1).max(50).optional(),
});

export type ChangeStatusInput = z.input<typeof changeStatusSchema>;
