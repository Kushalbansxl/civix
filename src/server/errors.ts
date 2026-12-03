import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { z } from "zod";

/**
 * Expected errors carry a status and a message that is safe to show users.
 * Anything else is treated as a bug: logged, and reported as a generic 500.
 */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const unauthorized = (message = "Please sign in to continue.") => new AppError(401, "UNAUTHORIZED", message);
export const forbidden = (message = "You don't have permission to do that.") => new AppError(403, "FORBIDDEN", message);
export const notFound = (message = "Not found.") => new AppError(404, "NOT_FOUND", message);
export const badRequest = (message: string, details?: unknown) => new AppError(400, "BAD_REQUEST", message, details);
/** The data changed since the user loaded it (e.g. another official updated the report). */
export const conflict = (message: string) => new AppError(409, "CONFLICT", message);
export const tooManyRequests = (retryAfterSeconds: number) =>
  new AppError(429, "RATE_LIMITED", "You're doing that too often. Please try again shortly.", { retryAfterSeconds });

export function validationError(error: z.ZodError) {
  return new AppError(422, "VALIDATION_FAILED", "Some fields need attention.", z.flattenError(error).fieldErrors);
}

/** Converts any thrown value into a JSON response for route handlers. */
export function toErrorResponse(error: unknown): NextResponse {
  // Let Next.js control-flow signals (redirect, notFound, dynamic rendering) through.
  unstable_rethrow(error);
  if (error instanceof AppError) {
    const headers: HeadersInit = {};
    if (error.status === 429) {
      const retry = (error.details as { retryAfterSeconds?: number } | undefined)?.retryAfterSeconds;
      if (retry) headers["Retry-After"] = String(retry);
    }
    return NextResponse.json(
      { error: { code: error.code, message: error.message, details: error.details } },
      { status: error.status, headers },
    );
  }
  console.error("Unhandled error in route handler:", error);
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." } },
    { status: 500 },
  );
}
