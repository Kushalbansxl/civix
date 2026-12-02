import { BadgeCheck, MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDate } from "@/lib/issues/format";
import type { PublicComment } from "@/server/services/comments";
import { cn } from "@/lib/utils";

type CommentListProps = {
  comments: PublicComment[];
  /** Shown for official replies (Decision L), e.g. "Official · Pune". */
  officialLabel: string;
};

/** The conversation under a report, oldest first. */
export function CommentList({ comments, officialLabel }: CommentListProps) {
  if (comments.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="No comments yet"
        description="Your voice matters. Be the first to weigh in on this report."
      />
    );
  }

  return (
    <ol className="space-y-3">
      {comments.map((comment) => (
        <li
          key={comment.id}
          className={cn(
            "rounded-xl border p-3",
            comment.isOfficial && "border-primary/30 bg-primary/5",
          )}
        >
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

            <span className="text-muted-foreground font-normal">
              {" · "}
              {formatDate(comment.createdAt)}
            </span>
          </p>

          <p className="whitespace-pre-line text-pretty">{comment.content}</p>
        </li>
      ))}
    </ol>
  );
}
