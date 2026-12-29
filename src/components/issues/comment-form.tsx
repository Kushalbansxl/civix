"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { Lock, Send } from "lucide-react";
import { addCommentAction } from "@/app/(public)/issues/[id]/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { COMMENT_MAX, commentContentSchema } from "@/lib/validations/comment";

type CommentFormProps = {
  issueId: string;
  signedIn: boolean;
  /** False for reports that don't accept comments (Decision J). */
  open: boolean;
  /** How the comment will be signed: "Citizen", or e.g. "Official · Pune". */
  shownAs: string;
};

/**
 * Write a comment. Validates in the browser for instant feedback (same Zod
 * schema as the server), then the server action saves it and refreshes the
 * page, so the new comment appears in the list from the database.
 */
export function CommentForm({ issueId, signedIn, open, shownAs }: CommentFormProps) {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!open) {
    return (
      <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <Lock className="size-4" aria-hidden /> Comments are closed for this report.
      </p>
    );
  }

  if (!signedIn) {
    return (
      <p className="text-sm text-muted-foreground">
        <Link
          href={`/login?next=${encodeURIComponent(`/issues/${issueId}`)}`}
          className="font-medium text-foreground underline underline-offset-4"
        >
          Sign in
        </Link>{" "}
        to join the conversation.
      </p>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // we send it ourselves, without a page reload

    // 1. Instant check in the browser (the server checks again).
    const parsed = commentContentSchema.safeParse(content);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid comment.");
      return;
    }

    setError(null);
    startTransition(async () => {
      // 2. Save it on the server.
      const result = await addCommentAction(issueId, parsed.data);
      startTransition(() => {
        if (result.ok) setContent(""); // posted: clear the box
        else setError(result.error); // keep the text, so nothing typed is lost
      });
    });
  }

  const remaining = COMMENT_MAX - content.length;

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor="comment" className="sr-only">
        Your comment
      </label>
      <Textarea
        id="comment"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Add useful details, e.g. whether it's getting worse."
        maxLength={COMMENT_MAX}
        rows={3}
        disabled={isPending}
        aria-invalid={error !== null}
        aria-describedby={error ? "comment-error" : "comment-hint"}
      />
      <div className="flex items-center justify-between gap-3">
        {error ? (
          <p id="comment-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : (
          <p id="comment-hint" className="text-xs text-muted-foreground">
            Shown as &ldquo;{shownAs}&rdquo;. Your name is never displayed.
            {remaining < 100 && ` ${remaining} characters left.`}
          </p>
        )}
        <Button type="submit" disabled={isPending} className="shrink-0">
          <Send aria-hidden /> {isPending ? "Posting…" : "Post"}
        </Button>
      </div>
    </form>
  );
}
