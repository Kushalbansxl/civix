"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

type ActiveToggleProps = {
  /** What is being turned on or off, for screen readers. */
  name: string;
  isActive: boolean;
  /** The server action, with the item's id already filled in (`.bind(null, id)`). */
  action: (isActive: boolean) => Promise<ActionResult<null>>;
};

/** Turns something off, or back on. No "are you sure?": it's easy to undo. */
export function ActiveToggle({ name, isActive, action }: ActiveToggleProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const label = isActive ? "Deactivate" : "Activate";

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await action(!isActive);
      startTransition(() => {
        if (!result.ok) setError(result.error);
      });
    });
  }

  return (
    <div className="space-y-2">
      <Button variant="outline" size="sm" onClick={handleClick} disabled={isPending} aria-label={`${label} ${name}`}>
        {isPending ? "Saving…" : label}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
