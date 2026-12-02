import { z } from "zod";

export const COMMENT_MAX = 1000;

/**
 * A comment as typed by a user. Shared by the form (instant feedback) and
 * the server (the real check). `.trim()` runs FIRST, so "   " can't pass .min(2).
 */
export const commentContentSchema = z
  .string()
  .trim()
  .min(2, "Write at least 2 characters")
  .max(COMMENT_MAX, `Comments can be at most ${COMMENT_MAX} characters`)
  .regex(/\p{L}/u, "Use words in your comment");

/**
 * Why someone flags a comment. A fixed list (not free text) so admins can
 * sort and count flags, and nobody can abuse the reason box itself.
 */
export const FLAG_REASONS = {
  SPAM: "Spam or advertising",
  ABUSIVE: "Abusive or hateful",
  PERSONAL_INFO: "Shares someone's personal information",
  FALSE_INFO: "False or misleading",
  OFF_TOPIC: "Not about this road problem",
} as const;

export type FlagReason = keyof typeof FLAG_REASONS;

export const flagReasonSchema = z.enum(Object.keys(FLAG_REASONS) as [FlagReason, ...FlagReason[]]);
