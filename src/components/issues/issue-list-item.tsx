import Link from "next/link";
import { ChevronUp, ImageOff, MapPin, MessageSquare } from "lucide-react";
import type { IssueStatus, Priority } from "@/generated/prisma/enums";
import {
  formatDate,
  formatLocation,
  formatReference,
} from "@/lib/issues/format";
import { PriorityBadge } from "./priority-badge";
import { StatusBadge } from "./status-badge";
import { CategoryBadge } from "./category-badge";

export type IssueListItemData = {
  id: string;
  referenceNumber: number;
  title: string;
  status: IssueStatus;
  priority: Priority | null;
  address: string | null;
  locality: string | null;
  city: string | null;
  upvoteCount: number;
  commentCount: number;
  createdAt: Date;
  category: { name: string; icon: string | null };
  images: { imageUrl: string }[];
};

/** Compact horizontal card used in "My reports" (and later in other lists). */
export function IssueListItem({
  issue,
  href,
}: {
  issue: IssueListItemData;
  href?: string;
}) {
  const cover = issue.images[0]?.imageUrl;

  return (
    <article className="flex relative gap-4 rounded-xl border bg-surface p-3 sm:p-4 transition-colors hover:bg-muted/50 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- user-uploaded content from our storage provider
          <img
            src={cover}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <ImageOff
            className="absolute inset-0 m-auto size-5 text-muted-foreground"
            aria-hidden
          />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={issue.status} size="sm" />
          <PriorityBadge priority={issue.priority} size="sm" />
        </div>
        <h3 className="line-clamp-2 leading-snug font-medium">
          <Link
            href={href ?? `/issues/${issue.id}`}
            className="after:absolute after:inset-0"
          >
            {issue.title}
          </Link>
        </h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="font-mono">
            {formatReference(issue.referenceNumber)}
          </span>
          <CategoryBadge
            name={issue.category.name}
            icon={issue.category.icon}
          />
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{formatLocation(issue)}</span>
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span>Reported {formatDate(issue.createdAt)}</span>
          <span
            className="inline-flex items-center gap-0.5"
            aria-label={`${issue.upvoteCount} upvotes`}
          >
            <ChevronUp className="size-3.5" aria-hidden /> {issue.upvoteCount}
          </span>
          <span
            className="inline-flex items-center gap-1"
            aria-label={`${issue.commentCount} comments`}
          >
            <MessageSquare className="size-3" aria-hidden />{" "}
            {issue.commentCount}
          </span>
        </div>
      </div>
    </article>
  );
}
