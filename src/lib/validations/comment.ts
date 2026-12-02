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
