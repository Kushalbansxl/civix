"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { BadgeCheck, Flag, Trash2, Undo2 } from "lucide-react";
import {
  deleteCommentAction,
  flagCommentAction,
  restoreCommentAction,
} from "@/app/(public)/issues/[id]/actions";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/issues/format";
import { cn } from "@/lib/utils";
import { FLAG_REASONS, type FlagReason } from "@/lib/validations/comment";
import type { PublicComment } from "@/server/services/comments";

/** How long "Undo" is offered after deleting (Decision M). */
const UNDO_SECONDS = 5;

type CommentItemProps = {
  comment: PublicComment;
  /** Shown for official replies (Decision L), e.g. "Official · Pune". */
  officialLabel: string;
  signedIn: boolean;
};

/**
 * One comment. A client component because the author can delete it, with a
 * 5-second "Undo" before it disappears for good.
 */
export function CommentItem({ comment, officialLabel, signedIn }: CommentItemProps) {
  const router = useRouter();
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  // Flagging: closed → choosing a reason → done.
  const [flagStep, setFlagStep] = useState<"closed" | "choosing" | "done">("closed");
  const [flagReason, setFlagReason] = useState<FlagReason>("SPAM");

  // After deleting, wait 5 s (time to Undo), then refresh the page so the
  // comment and the comment count come fresh from the database.
  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(() => router.refresh(), UNDO_SECONDS * 1000);
    return () => clearTimeout(timer); // Undo (or leaving the page) cancels it
  }, [deleted, router]);

  // Decision N: authors can delete their own comments, except official responses.
  const canDelete = comment.isMine && !comment.isOfficial;
  // Anyone signed in may flag someone else's comment, official ones included (Decision O).
  const canFlag = signedIn && !comment.isMine;

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteCommentAction(comment.id);
      startTransition(() => {
        if (result.ok) setDeleted(true);
        else setError(result.error);
      });
    });
  }

  function handleUndo() {
    setError(null);
    startTransition(async () => {
      const result = await restoreCommentAction(comment.id);
      startTransition(() => {
        if (result.ok) setDeleted(false);
        else setError(result.error);
      });
    });
  }

  function handleFlag() {
    setError(null);
    startTransition(async () => {
      const result = await flagCommentAction(comment.id, flagReason);
      startTransition(() => {
        if (result.ok) setFlagStep("done");
        else setError(result.error);
      });
    });
  }

  if (deleted) {
    return (
      <li className="flex items-center justify-between gap-3 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
        <span role="status">Comment deleted.</span>
        <Button variant="ghost" size="sm" onClick={handleUndo} disabled={isPending}>
          <Undo2 aria-hidden /> Undo
        </Button>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </li>
    );
  }

  return (
    <li className={cn("rounded-xl border p-3", comment.isOfficial && "border-primary/30 bg-primary/5")}>
      <div className="flex items-start justify-between gap-2">
        <p className="inline-flex flex-wrap items-center gap-1 text-sm font-medium">
          {comment.isOfficial ? (
            <>
              <BadgeCheck className="size-4 text-primary" aria-hidden />
              {officialLabel}
            </>
          ) : (
            "Citizen"
          )}
          {comment.isMine && " (you)"}
          <span className="font-normal text-muted-foreground">
            {" · "}
            {formatDate(comment.createdAt)}
          </span>
        </p>
        {canFlag && flagStep === "closed" && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setFlagStep("choosing")}
            aria-label="Flag this comment"
            title="Flag this comment"
          >
            <Flag aria-hidden />
          </Button>
        )}
        {canDelete && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleDelete}
            disabled={isPending}
            aria-label="Delete your comment"
            title="Delete your comment"
          >
            <Trash2 aria-hidden />
          </Button>
        )}
      </div>
      <p className="whitespace-pre-line text-pretty">{comment.content}</p>
      {comment.editedAt && (
        <p className="mt-1 text-xs text-muted-foreground">
          Edited by an administrator · {formatDate(comment.editedAt)}
        </p>
      )}
      {flagStep === "choosing" && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-muted/60 p-2 text-sm">
          <label htmlFor={`flag-${comment.id}`}>Why are you flagging this?</label>
          <select
            id={`flag-${comment.id}`}
            value={flagReason}
            onChange={(event) => setFlagReason(event.target.value as FlagReason)}
            className="h-8 rounded-lg border border-input bg-surface px-2 text-sm"
          >
            {Object.entries(FLAG_REASONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <Button size="sm" onClick={handleFlag} disabled={isPending}>
            Flag
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setFlagStep("closed")} disabled={isPending}>
            Cancel
          </Button>
        </div>
      )}
      {flagStep === "done" && (
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          Thanks. An admin will review this comment.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-1 text-sm text-destructive">
          {error}
        </p>
      )}
    </li>
  );
}
