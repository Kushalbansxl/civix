import { IssueStatus } from "@/generated/prisma/enums";

/**
 * Statuses that still accept upvotes (Decision G): the problem is verified
 * and still on the road. Resolved and rejected reports keep their existing
 * votes but are locked; pending reports aren't public yet.
 *
 * Shared by the upvote button (to show it locked) and the vote service
 * (which enforces it), so the two can never disagree.
 */
export const VOTABLE_STATUSES: IssueStatus[] = [
  IssueStatus.VERIFIED,
  IssueStatus.UNDER_PROCESS,
  IssueStatus.WORK_IN_PROGRESS,
  IssueStatus.REOPENED,
];

export function isVotable(status: IssueStatus): boolean {
  return VOTABLE_STATUSES.includes(status);
}
