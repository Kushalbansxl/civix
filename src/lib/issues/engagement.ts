import { IssueStatus } from "@/generated/prisma/enums";

/**
 * "Active" reports: verified and still a problem on the road. Only these
 * accept upvotes (Decision G) and new comments (Decision J). Resolved and
 * rejected reports keep their votes and comments but are locked; pending
 * reports aren't public yet.
 *
 * Shared by the buttons/forms (to show them locked) and the services
 * (which enforce it), so the two can never disagree.
 */
export const ACTIVE_STATUSES: IssueStatus[] = [
  IssueStatus.VERIFIED,
  IssueStatus.UNDER_PROCESS,
  IssueStatus.WORK_IN_PROGRESS,
  IssueStatus.REOPENED,
];

/** Separate functions, so the two rules can differ later if needed. */
export function isVotable(status: IssueStatus): boolean {
  return ACTIVE_STATUSES.includes(status);
}

export function isCommentable(status: IssueStatus): boolean {
  return ACTIVE_STATUSES.includes(status);
}
