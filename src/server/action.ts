import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { AppError } from "@/server/errors";

/**
 * Runs server-action logic and converts errors into an ActionResult.
 * Expected AppErrors keep their user-facing message; anything else is logged
 * and replaced with a generic message so internals never reach the client.
 */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    unstable_rethrow(error); // e.g. redirect() must still work inside actions
    if (error instanceof AppError) {
      const fieldErrors =
        error.code === "VALIDATION_FAILED" ? (error.details as Record<string, string[] | undefined>) : undefined;
      return { ok: false, error: error.message, fieldErrors };
    }
    console.error("Unhandled error in server action:", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
