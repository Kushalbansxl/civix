"use client";

import { useState, useTransition } from "react";
import { dismissFlagsAction, editCommentAction, hideCommentAction } from "@/app/admin/moderation/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";
import { COMMENT_MAX, FLAG_REASONS, type FlagReason } from "@/lib/validations/comment";

type ModerationActionsProps = {
  commentId: string;
  isOfficial: boolean;
  content: string;
  defaultReason: FlagReason;
};

/** Dismiss, or: hide a citizen's comment (with a reason), edit an official response. */
export function ModerationActions({ commentId, isOfficial, content, defaultReason }: ModerationActionsProps) {
  const [reason, setReason] = useState<FlagReason>(defaultReason);
  // null = not editing.
  const [draft, setDraft] = useState<string | null>(null);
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

  if (draft !== null) {
    return (
      <div className="space-y-2">
        <label htmlFor={`edit-${commentId}`} className="text-sm font-medium">
          Edit the official response
        </label>
        <Textarea
          id={`edit-${commentId}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={COMMENT_MAX}
          disabled={isPending}
          aria-describedby={`edit-${commentId}-hint`}
        />
        <p id={`edit-${commentId}-hint`} className="text-xs text-muted-foreground">
          Citizens will see that an administrator edited it. The original is kept in the audit log, and the official is
          told.
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <Button size="sm" disabled={isPending} onClick={() => run(() => editCommentAction(commentId, draft))}>
            {isPending ? "Saving…" : "Save changes"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={isPending}
            onClick={() => {
              setDraft(null);
              setError(null);
            }}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {isOfficial ? (
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => setDraft(content)}>
            Edit response
          </Button>
        ) : (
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
