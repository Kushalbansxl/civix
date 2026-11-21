"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./empty-state";

type ErrorStateProps = {
  title?: string;
  description?: string;
  /** Re-render the failed segment (from error.tsx `reset`). */
  onRetry?: () => void;
  /** Server-side error digest, safe to show for support requests. */
  digest?: string;
};

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this page. Please try again in a moment.",
  onRetry,
  digest,
}: ErrorStateProps) {
  return (
    <EmptyState
      icon={TriangleAlert}
      title={title}
      description={
        <>
          {description}
          {digest && (
            <span className="mt-2 block font-mono text-xs text-muted-foreground/80">Reference: {digest}</span>
          )}
        </>
      }
      action={
        onRetry && (
          <Button variant="outline" onClick={onRetry}>
            <RefreshCw aria-hidden /> Try again
          </Button>
        )
      }
    />
  );
}
