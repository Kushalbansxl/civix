import "server-only";
import { IssueStatus, type Priority, type RejectionReason } from "@/generated/prisma/enums";
import { PRIORITY_META } from "@/lib/issues/display";
import type { FlagReason } from "@/lib/validations/comment";

/**
 * The words of every notification (Decision W), in one place.
 * No personal names anywhere (Decision C): the authority or department speaks
 * (Decision L). Each message names the report, so it makes sense on its own.
 */
export type NotificationText = { title: string; message: string };

/** Why a report was rejected, phrased to follow "…was rejected because ". */
const REJECTION_PHRASES: Record<RejectionReason, string> = {
  DUPLICATE: "it has already been reported",
  INVALID: "it isn't a valid road problem",
  MISLEADING: "it was misleading or inaccurate",
  INAPPROPRIATE: "it contained inappropriate content",
  OUT_OF_JURISDICTION: "it is outside this authority's area",
  OTHER: "of a reason given in the remarks",
};

type StatusChange = {
  reference: string; // "CVX-00031"
  to: IssueStatus;
  authorityName: string | null; // "Pune Municipal Corporation"
  departmentName: string | null; // "Road Department"
  priority: Priority | null;
  rejectionReason: RejectionReason | null;
};

export function statusChangeText({
  reference,
  to,
  authorityName,
  departmentName,
  priority,
  rejectionReason,
}: StatusChange): NotificationText {
  const by = (name: string | null) => (name ? ` by ${name}` : "");

  switch (to) {
    case IssueStatus.VERIFIED:
      return {
        title: `${reference} has been verified`,
        message: `Report ${reference} has been verified${by(authorityName)}${
          priority ? ` as a ${PRIORITY_META[priority].label}` : ""
        }.`,
      };
    case IssueStatus.UNDER_PROCESS:
      // Your Decision W text.
      return {
        title: `${reference} is under process`,
        message: `Report ${reference} is under process${by(departmentName)}.`,
      };
    case IssueStatus.WORK_IN_PROGRESS:
      return {
        title: `Repair work started on ${reference}`,
        message: `Repair work has started on report ${reference}${by(departmentName)}.`,
      };
    case IssueStatus.RESOLVED:
      return {
        title: `${reference} has been resolved`,
        message: `Report ${reference} has been marked as resolved${by(departmentName)}.`,
      };
    case IssueStatus.REOPENED:
      return {
        title: `${reference} has been reopened`,
        message: `Report ${reference} has been reopened: the problem is back.`,
      };
    case IssueStatus.REJECTED:
      // Your Decision W text, for every rejection reason.
      return {
        title: `${reference} was rejected`,
        message: `Report ${reference} was rejected because ${
          rejectionReason ? REJECTION_PHRASES[rejectionReason] : "it didn't meet the criteria"
        }.`,
      };
    default:
      return { title: `${reference} was updated`, message: `Report ${reference} has a new status.` };
  }
}

/**
 * A new comment. Deliberately WITHOUT the comment's text: if it's later
 * deleted or hidden by a moderator, a copy would otherwise live on in
 * everyone's notifications.
 */
export function commentText(reference: string, officialLabel: string | null): NotificationText {
  return officialLabel
    ? { title: `Official response on ${reference}`, message: `${officialLabel} responded on report ${reference}.` }
    : { title: `New comment on ${reference}`, message: `A citizen commented on report ${reference}.` };
}

/** Why a comment was hidden, phrased to follow "…because it ". */
const HIDDEN_PHRASES: Record<FlagReason, string> = {
  SPAM: "was spam or advertising",
  ABUSIVE: "was abusive or hateful",
  PERSONAL_INFO: "shared someone's personal information",
  FALSE_INFO: "was false or misleading",
  OFF_TOPIC: "wasn't about this road problem",
};

/**
 * Told to the author of a hidden comment (Decision A6): the reason, but not
 * that someone flagged it, so nobody goes looking for who did.
 */
export function commentHiddenText(reference: string, reason: FlagReason): NotificationText {
  return {
    title: `Your comment on ${reference} was hidden`,
    message: `Your comment on report ${reference} was hidden by an admin because it ${HIDDEN_PHRASES[reason]}.`,
  };
}

/** Told to the official whose flagged response an admin changed. */
export function commentEditedText(reference: string): NotificationText {
  return {
    title: `Your response on ${reference} was edited`,
    message: `Your response on report ${reference} was edited by an admin. Open the report to read it.`,
  };
}
