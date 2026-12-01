"use client";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Bell, BellPlus } from "lucide-react";
import { setFollowAction } from "@/app/(public)/issues/[id]/actions";
import { Button } from "@/components/ui/button";

type FollowButtonProps = {
  issueId: string;
  initialFollowing: boolean;
  signedIn: boolean;
};

export function FollowButton({
  issueId,
  initialFollowing,
  signedIn,
}: FollowButtonProps) {
  const [state, setState] = useState(initialFollowing);
  const [optimistic, setOptimistic] = useOptimistic(state);
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!signedIn) {
    return (
      <Button asChild variant="outline">
        <Link href={`/login?next=${encodeURIComponent(`/issues/${issueId}`)}`}>
          <BellPlus aria-hidden /> Follow
        </Link>
      </Button>
    );
  }

  function handleFollow() {
    const next = !optimistic;

    startTransition(async () => {
      setError(null);
      setOptimistic(next);

      const result = await setFollowAction(issueId, next);
      startTransition(() => {
        if (result.ok)
          setState(result.data.following); // trust the SERVER's answer
        else setError(result.error); // the real message
      });
    });
  }

  return (
    <div>
      <Button
        variant={optimistic ? "secondary" : "outline"}
        aria-pressed={optimistic}
        onClick={handleFollow}
      >
        {optimistic ? <Bell aria-hidden /> : <BellPlus aria-hidden />}
        {optimistic ? "Following" : "Follow"}
      </Button>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
