import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { CommentItem } from "./comment-item";
import type { PublicComment } from "@/server/services/comments";

type CommentListProps = {
  comments: PublicComment[];
  /** Shown for official replies (Decision L), e.g. "Official · Pune". */
  officialLabel: string;
  signedIn: boolean;
};

/** The conversation under a report, oldest first. */
export function CommentList({ comments, officialLabel, signedIn }: CommentListProps) {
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
        <CommentItem key={comment.id} comment={comment} officialLabel={officialLabel} signedIn={signedIn} />
      ))}
    </ol>
  );
}
