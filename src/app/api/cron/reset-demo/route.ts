import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/server/env";
import { toErrorResponse, unauthorized } from "@/server/errors";
import { resetDemo } from "@/server/services/demo-reset";

/** Seconds the host lets this run. Longer than the transaction's own limit. */
export const maxDuration = 60;

const hash = (text: string) => createHash("sha256").update(text).digest();

/** Compares in constant time, so response times don't reveal the secret. */
function isScheduler(request: NextRequest): boolean {
  if (!env.CRON_SECRET) return false;
  return timingSafeEqual(hash(request.headers.get("authorization") ?? ""), hash(`Bearer ${env.CRON_SECRET}`));
}

/**
 * GET /api/cron/reset-demo — called every night by Vercel Cron (vercel.json),
 * which always uses GET and sends CRON_SECRET in the Authorization header.
 */
export async function GET(request: NextRequest) {
  try {
    if (!isScheduler(request)) throw unauthorized("Not allowed.");
    return NextResponse.json(await resetDemo(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error);
  }
}
