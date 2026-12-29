"use client";

import { useState, useTransition } from "react";
import { dismissFlagsAction, hideCommentAction } from "@/app/admin/moderation/actions";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { FLAG_REASONS, type FlagReason } from "@/lib/validations/comment";

type ModerationActionsProps = { commentId: string; isOfficial: boolean; defaultReason: FlagReason };

/** Hide (with a reason) or dismiss. Official responses can't be hidden. */
export function ModerationActions({ commentId, isOfficial, defaultReason }: ModerationActionsProps) {
  const [reason, setReason] = useState<FlagReason>(defaultReason);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult<null>>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      startTransition(() => {
        // On success refresh() removes this comment from the list.
        if (!result.ok) setError(result.error);
      });
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {!isOfficial && (
          <>
            <label htmlFor={`reason-${commentId}`} className="text-sm">
              Reason told to the author
            </label>
            <select
              id={`reason-${commentId}`}
              value={reason}
              onChange={(event) => setReason(event.target.value as FlagReason)}
              disabled={isPending}
              className="h-7 rounded-lg border border-input bg-surface px-2 text-sm"
            >
              {Object.entries(FLAG_REASONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="destructive"
              disabled={isPending}
              onClick={() => run(() => hideCommentAction(commentId, reason))}
            >
              Hide comment
            </Button>
          </>
        )}
        <Button
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() => run(() => dismissFlagsAction(commentId))}
        >
          Dismiss: comment is fine
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
