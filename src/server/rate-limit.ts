import "server-only";
import { db } from "@/server/db";
import { tooManyRequests } from "@/server/errors";

type RateLimitRule = { limit: number; windowMs: number };

/** Named limits for app actions (auth endpoints are limited by Better Auth). */
export const RATE_LIMITS = {
  imageUpload: { limit: 40, windowMs: 60 * 60 * 1000 }, // 40 images / hour
  issueCreate: { limit: 10, windowMs: 60 * 60 * 1000 }, // 10 reports / hour
  geocode: { limit: 60, windowMs: 60 * 1000 }, // 60 lookups / minute
  imageDelete: { limit: 60, windowMs: 60 * 60 * 1000 }, // 60 deletes / hour
  vote: { limit: 120, windowMs: 60 * 60 * 1000 }, // 120 vote changes / hour
  follow: { limit: 120, windowMs: 60 * 60 * 1000 }, // 120 follow changes / hour
  comment: { limit: 20, windowMs: 60 * 60 * 1000 }, // 20 comments / hour
  commentDelete: { limit: 30, windowMs: 60 * 60 * 1000 }, // 30 deletions / hour
  flag: { limit: 20, windowMs: 60 * 60 * 1000 }, // 20 flags / hour
  passwordChange: { limit: 10, windowMs: 60 * 60 * 1000 }, // 10 attempts / hour
  emailCode: { limit: 5, windowMs: 60 * 60 * 1000 }, // 5 codes per mailbox / hour
  accountDelete: { limit: 5, windowMs: 60 * 60 * 1000 }, // 5 attempts / hour: each one could be a password guess
  demoSignIn: { limit: 60, windowMs: 60 * 60 * 1000 }, // 60 per address / hour
  staffAccount: { limit: 30, windowMs: 60 * 60 * 1000 }, // 30 accounts created or handed over / hour
} satisfies Record<string, RateLimitRule>;

/**
 * Fixed-window limiter stored in Postgres (the `rate_limits` table shared with
 * Better Auth, under an `app:` key prefix). A single atomic upsert, so
 * concurrent requests can't slip past the limit, and it works across
 * serverless instances without Redis.
 *
 * Throws a 429 AppError when the limit is exceeded.
 */
export async function enforceRateLimit(name: keyof typeof RATE_LIMITS, subject: string): Promise<void> {
  const { limit, windowMs } = RATE_LIMITS[name];
  const key = `app:${name}:${subject}`;
  const now = Date.now();
  const windowStartedBefore = now - windowMs;

  const [row] = await db.$queryRaw<{ count: number; lastRequest: bigint }[]>`
    INSERT INTO rate_limits (id, key, count, "lastRequest")
    VALUES (gen_random_uuid()::text, ${key}, 1, ${now})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits."lastRequest" <= ${windowStartedBefore} THEN 1 ELSE rate_limits.count + 1 END,
      "lastRequest" = CASE WHEN rate_limits."lastRequest" <= ${windowStartedBefore} THEN ${now} ELSE rate_limits."lastRequest" END
    RETURNING count, "lastRequest"`;

  if (row && row.count > limit) {
    const resetAt = Number(row.lastRequest) + windowMs;
    throw tooManyRequests(Math.max(1, Math.ceil((resetAt - now) / 1000)));
  }
}
