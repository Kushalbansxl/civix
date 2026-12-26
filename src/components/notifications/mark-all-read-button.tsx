"use client";

import { useState, useTransition } from "react";
import { CheckCheck } from "lucide-react";
import { markAllReadAction } from "@/app/(citizen)/notifications/actions";
import { Button } from "@/components/ui/button";

export function MarkAllReadButton() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    setError(null);

    startTransition(async () => {
      const result = await markAllReadAction();

      if (!result.ok) {
        setError(result.error);
      }
    });
  }

  return (
    <div>
      <Button variant="outline" disabled={isPending} onClick={handleClick}>
        <CheckCheck aria-hidden />
        {isPending ? "Marking..." : "Mark all as read"}
      </Button>

      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
