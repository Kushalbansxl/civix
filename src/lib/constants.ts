import type { Role } from "@/generated/prisma/enums";

export const ROLE_LABELS: Record<Role, string> = {
  CITIZEN: "Citizen",
  OFFICIAL: "Official",
  ADMIN: "Administrator",
};

/**
 * Audit-log actions in plain words. The database keeps the short code
 * ("issue.status.verified"), so wording can change without touching history.
 * Add a line here for every new `action` a service writes.
 */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  "issue.status.verified": "Verified a report",
  "issue.status.rejected": "Rejected a report",
  "issue.status.under_process": "Started processing a report",
  "issue.status.work_in_progress": "Started repair work on a report",
  "issue.status.resolved": "Marked a report as resolved",
  "issue.status.reopened": "Reopened a report",
  "issue.jurisdiction.assign": "Gave a report to an authority",
  "comment.hide": "Hid a flagged comment",
  "comment.edit": "Edited a flagged official response",
  "comment.flags.dismiss": "Dismissed the flags on a comment",
  "department.activate": "Activated a department",
  "department.deactivate": "Deactivated a department",
  "category.activate": "Activated a category",
  "category.deactivate": "Deactivated a category",
  "user.staff.create": "Created a staff account",
  "user.staff.hand_over": "Handed over a staff account",
};
