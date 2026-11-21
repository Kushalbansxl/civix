"use client";

import { useEffect } from "react";
import { ErrorState } from "./error-state";

export type RouteErrorProps = { error: unknown; retry: () => void };

/**
 * Body of every error.tsx. In production, server errors arrive with a generic
 * message plus a `digest` that matches the server log, so no internals leak.
 */
export function RouteError({ error, retry }: RouteErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <ErrorState onRetry={retry} digest={digest} />
    </div>
  );
}
