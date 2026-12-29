import type { Metadata } from "next";
import Link from "next/link";
import { Flag } from "lucide-react";
import { ModerationActions } from "@/components/admin/moderation-actions";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatReference } from "@/lib/issues/format";
import { FLAG_REASONS, type FlagReason } from "@/lib/validations/comment";
import { requirePermission } from "@/server/auth/session";
import { listFlaggedComments } from "@/server/services/moderation";

export const metadata: Metadata = { title: "Moderation" };

/** Flags store the reason's text; the form needs its key. */
function reasonKey(label: string | undefined): FlagReason {
  const match = Object.entries(FLAG_REASONS).find(([, text]) => text === label);
  return (match?.[0] as FlagReason | undefined) ?? "SPAM";
}

/** Comments people have flagged, most flagged first. */
export default async function ModerationPage() {
  const admin = await requirePermission("content:moderate");
  const comments = await listFlaggedComments(admin);

  return (
    <div className="space-y-6">
      <PageHeader title="Moderation" description="Comments people have flagged, most flagged first." />

      {comments.length === 0 ? (
        <EmptyState icon={Flag} title="Nothing to review" description="Flagged comments will appear here." />
      ) : (
        <ul className="space-y-3">
          {comments.map((comment) => {
            const mostCommon = [...comment.reasons].sort((a, b) => b.count - a.count)[0]?.label;

            return (
              <li key={comment.id} className="space-y-3 rounded-xl border bg-surface p-4">
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant={comment.isOfficial ? "default" : "secondary"}>
                    {comment.isOfficial ? "Official" : "Citizen"}
                  </Badge>
                  <Link href={`/issues/${comment.issue.id}`} className="underline underline-offset-4">
                    {formatReference(comment.issue.referenceNumber)}
                  </Link>
                  <span>{formatDate(comment.createdAt)}</span>
                </div>
                <p className="whitespace-pre-line text-pretty">{comment.content}</p>
                <p className="text-sm text-muted-foreground">
                  {comment.flagCount} {comment.flagCount === 1 ? "flag" : "flags"}:{" "}
                  {comment.reasons.map(({ label, count }) => `${label} (${count})`).join(", ")}
                </p>
                <ModerationActions
                  commentId={comment.id}
                  isOfficial={comment.isOfficial}
                  content={comment.content}
                  defaultReason={reasonKey(mostCommon)}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
