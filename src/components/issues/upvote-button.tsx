"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { ChevronUp, Lock } from "lucide-react";
import { setVoteAction } from "@/app/(public)/issues/[id]/actions";
import type { IssueStatus } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { isVotable } from "@/lib/issues/engagement";
import { cn } from "@/lib/utils";
import type { VoteState } from "@/server/services/votes";

type UpvoteButtonProps = {
  issueId: string;
  status: IssueStatus;
  /** Vote state when the page loaded (from the server). */
  initialState: VoteState;
  signedIn: boolean;
};

/**
 * "This affects me too." Optimistic: the click shows its result at once,
 * then the server confirms it, or the change is undone and an error shown.
 */
export function UpvoteButton({ issueId, status, initialState, signedIn }: UpvoteButtonProps) {
  // `state` = what the server last confirmed.
  const [state, setState] = useState(initialState);
  // `optimistic` = what we SHOW: equals `state`, except while a request is
  // running, when it shows the expected result. When the request finishes
  // it falls back to `state`, so a failed request undoes itself.
  const [optimistic, setOptimistic] = useOptimistic(state);
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const count = optimistic.upvoteCount;
  const label = `${count} ${count === 1 ? "upvote" : "upvotes"}`;

  // Decision H: signed out → a link to sign in that comes back here.
  if (!signedIn) {
    return (
      <Button asChild variant="outline">
        <Link href={`/login?next=${encodeURIComponent(`/issues/${issueId}`)}`}>
          <ChevronUp aria-hidden /> Upvote · {label}
        </Link>
      </Button>
    );
  }

  // Decision G: resolved / rejected / pending → show the count, locked.
  if (!isVotable(status)) {
    return (
      <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <Lock className="size-4" aria-hidden /> {label} · voting closed
      </p>
    );
  }

  function handleClick() {
    const voted = !optimistic.voted;
    setError(null);
    startTransition(async () => {
      setOptimistic({ voted, upvoteCount: optimistic.upvoteCount + (voted ? 1 : -1) });
      const result = await setVoteAction(issueId, voted);
      // State updates after an `await` must be wrapped in a transition again.
      startTransition(() => {
        if (result.ok) setState(result.data);
        else setError(result.error);
      });
    });
  }

  return (
    <div className="space-y-1">
      <Button
        variant={optimistic.voted ? "default" : "outline"}
        aria-pressed={optimistic.voted}
        onClick={handleClick}
        className={cn("tabular-nums")}
      >
        <ChevronUp aria-hidden /> {optimistic.voted ? "Upvoted" : "Upvote"} · {label}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
