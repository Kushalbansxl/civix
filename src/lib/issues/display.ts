import {
  Ban,
  BadgeCheck,
  CircleCheckBig,
  CircleDashed,
  ClipboardList,
  Clock,
  HardHat,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import type { IssueStatus, Priority, RejectionReason } from "@/generated/prisma/enums";

/**
 * Single source of truth for how statuses and priorities look and read.
 * Every badge, filter, map marker and chart pulls from here, so wording and
 * colours stay consistent across the citizen app and the government dashboard.
 *
 * Colour rule: red / yellow / green belong to PRIORITY only. Statuses use other
 * hues and always carry an icon + label, so meaning never depends on colour alone.
 */

type StatusMeta = {
  label: string;
  description: string;
  icon: LucideIcon;
  /** Badge colours (text, background, border). */
  className: string;
};

export const STATUS_META: Record<IssueStatus, StatusMeta> = {
  PENDING_VERIFICATION: {
    label: "Pending verification",
    description: "Submitted and waiting for an official to review it.",
    icon: Clock,
    className: "text-slate-700 bg-slate-100 border-slate-200 dark:text-slate-300 dark:bg-slate-800/60 dark:border-slate-700",
  },
  VERIFIED: {
    label: "Verified",
    description: "An authorised official has confirmed the issue.",
    icon: BadgeCheck,
    className: "text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-950/50 dark:border-blue-900",
  },
  UNDER_PROCESS: {
    label: "Under process",
    description: "Accepted for processing or assignment to a department.",
    icon: ClipboardList,
    className: "text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950/50 dark:border-indigo-900",
  },
  WORK_IN_PROGRESS: {
    label: "Work in progress",
    description: "Repair work has started.",
    icon: HardHat,
    className: "text-violet-700 bg-violet-50 border-violet-200 dark:text-violet-300 dark:bg-violet-950/50 dark:border-violet-900",
  },
  RESOLVED: {
    label: "Resolved",
    description: "Repair work has been reported as completed.",
    icon: CircleCheckBig,
    className: "text-teal-700 bg-teal-50 border-teal-200 dark:text-teal-300 dark:bg-teal-950/50 dark:border-teal-900",
  },
  REJECTED: {
    label: "Rejected",
    description: "Closed by an official, with a stated reason.",
    icon: Ban,
    className: "text-zinc-600 bg-zinc-100 border-zinc-200 dark:text-zinc-400 dark:bg-zinc-800/60 dark:border-zinc-700",
  },
  REOPENED: {
    label: "Reopened",
    description: "Reported as unresolved again after a repair.",
    icon: RotateCcw,
    className: "text-fuchsia-700 bg-fuchsia-50 border-fuchsia-200 dark:text-fuchsia-300 dark:bg-fuchsia-950/50 dark:border-fuchsia-900",
  },
};

/** Normal lifecycle order, used for timelines and the landing page. */
export const STATUS_LIFECYCLE: IssueStatus[] = [
  "PENDING_VERIFICATION",
  "VERIFIED",
  "UNDER_PROCESS",
  "WORK_IN_PROGRESS",
  "RESOLVED",
];

type PriorityMeta = {
  label: string;
  shortLabel: string;
  description: string;
  examples: string[];
  /** Badge colours. */
  className: string;
  /** Solid dot / marker colour. */
  dotClassName: string;
};

export const PRIORITY_META: Record<Priority, PriorityMeta> = {
  RED: {
    label: "Red alert",
    shortLabel: "Red",
    description: "High priority — needs urgent attention.",
    examples: ["Severe or multiple large potholes", "Extensive road damage", "Hazardous road conditions"],
    className: "text-priority-red bg-priority-red/10 border-priority-red/25",
    dotClassName: "bg-priority-red",
  },
  YELLOW: {
    label: "Yellow alert",
    shortLabel: "Yellow",
    description: "Medium priority — inspect and repair in good time.",
    examples: ["Moderate road damage", "Several smaller potholes", "Deteriorating surface"],
    className: "text-amber-700 bg-priority-yellow/15 border-priority-yellow/40 dark:text-priority-yellow",
    dotClassName: "bg-priority-yellow",
  },
  GREEN: {
    label: "Green alert",
    shortLabel: "Green",
    description: "Low priority — monitor and schedule maintenance.",
    examples: ["Minor cracks", "Small surface damage", "Early wear"],
    className: "text-priority-green bg-priority-green/10 border-priority-green/25",
    dotClassName: "bg-priority-green",
  },
};

/** Shown while an official hasn't assessed the issue yet (priority is NULL). */
export const UNASSESSED_PRIORITY = {
  label: "Not yet assessed",
  shortLabel: "Unassessed",
  icon: CircleDashed,
  className: "text-muted-foreground bg-muted border-border",
  dotClassName: "bg-muted-foreground/40",
};

export const PRIORITY_ORDER: Priority[] = ["RED", "YELLOW", "GREEN"];

/** Why an official rejected a report, in plain words. */
export const REJECTION_REASON_LABELS: Record<RejectionReason, string> = {
  DUPLICATE: "Duplicate of an existing report",
  INVALID: "Not a valid road problem",
  MISLEADING: "Misleading or inaccurate",
  INAPPROPRIATE: "Inappropriate content",
  OUT_OF_JURISDICTION: "Outside this authority's area",
  OTHER: "Other reason",
};
