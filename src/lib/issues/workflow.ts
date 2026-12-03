import { IssueStatus } from "@/generated/prisma/enums";

/**
 * The status workflow (Decision P): which status may follow which.
 * Strictly forward; REJECTED is final.
 *
 * Used by the review UI (to show only valid actions) AND enforced by the
 * server (the review service refuses anything else).
 */
export const ALLOWED_TRANSITIONS: Record<IssueStatus, readonly IssueStatus[]> = {

  PENDING_VERIFICATION:  [IssueStatus.VERIFIED, IssueStatus.REJECTED],
  VERIFIED: [IssueStatus.UNDER_PROCESS],
  UNDER_PROCESS: [IssueStatus.WORK_IN_PROGRESS],
  WORK_IN_PROGRESS: [IssueStatus.RESOLVED],
  RESOLVED: [IssueStatus.REOPENED],
  REOPENED: [IssueStatus.UNDER_PROCESS],
  REJECTED: []
};

/** Whether a report may move from `from` to `to`. */
export function canTransition(from: IssueStatus, to: IssueStatus): boolean {
  
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/** The button text for moving a report INTO each status. */
export const TRANSITION_LABELS: Record<IssueStatus, string> = {
  PENDING_VERIFICATION: "Back to pending", // never allowed by Decision P, but every status needs a label
  VERIFIED: "Verify",
  REJECTED: "Reject",
  UNDER_PROCESS: "Start processing",
  WORK_IN_PROGRESS: "Start repair work",
  RESOLVED: "Mark as resolved",
  REOPENED: "Reopen",
};