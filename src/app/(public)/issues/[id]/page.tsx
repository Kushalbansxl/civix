import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense, type ReactNode } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquare,
  XCircle,
} from "lucide-react";
import { IssueStatus } from "@/generated/prisma/enums";
import { CategoryBadge } from "@/components/issues/category-badge";
import { IssuePhotos } from "@/components/issues/issue-photos";
import { PriorityBadge } from "@/components/issues/priority-badge";
import { StatusBadge } from "@/components/issues/status-badge";
import { UpvoteButton } from "@/components/issues/upvote-button";
import { IssueLocationMap } from "@/components/map/issue-location-map";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { REJECTION_REASON_LABELS } from "@/lib/issues/display";
import {
  formatDate,
  formatLocation,
  formatReference,
} from "@/lib/issues/format";
import { getCurrentUser } from "@/server/auth/session";
import { canReviewIssue, getIssueForViewer, type IssueDetail } from "@/server/services/issues";
import { getVoteState } from "@/server/services/votes";
import { IssueTimeline } from "@/components/issues/issue-timeline";
import { isFollowing } from "@/server/services/follows";
import { FollowButton } from "@/components/issues/follow-button";
import { listComments } from "@/server/services/comments";
import { CommentForm } from "@/components/issues/comment-form";
import { CommentList } from "@/components/issues/comment-list";
import { isCommentable } from "@/lib/issues/engagement";

/**
 * Both generateMetadata (the tab title) and the page need the issue. React's
 * `cache` runs this once per request and shares the result, so the database
 * is queried once, and BOTH go through the same visibility rules.
 */
const loadIssue = cache(async (id: string) =>
  getIssueForViewer(id, await getCurrentUser()),
);

export async function generateMetadata({
  params,
}: PageProps<"/issues/[id]">): Promise<Metadata> {
  const result = await loadIssue((await params).id);
  // Same answer as the page: never reveal a title the viewer may not see.
  if (!result) return { title: "Report not found" };

  const { issue } = result;
  return {
    title: `${formatReference(issue.referenceNumber)} · ${issue.title}`,
    description: issue.description.slice(0, 160),
  };
}

/**
 * One road issue: /issues/[id]
 *
 * Who may see it is decided by getIssueForViewer(); anything it refuses
 * (doesn't exist, deleted, or not allowed) is shown as "not found".
 * Reads the session, so the content renders inside <Suspense>.
 */
export default function IssuePage({ params }: PageProps<"/issues/[id]">) {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <Link
        href="/issues"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> All reports
      </Link>
      <Suspense fallback={<IssueSkeleton />}>
        <IssueContent params={params} />
      </Suspense>
    </main>
  );
}

async function IssueContent({
  params,
}: {
  params: PageProps<"/issues/[id]">["params"];
}) {
  const result = await loadIssue((await params).id);
  if (!result) notFound();

  const { issue, isReporter } = result;
  // Both are cached/cheap: getCurrentUser() already ran inside loadIssue().
  const viewer = await getCurrentUser();
  const [voteState, followState, comments, postsAsOfficial] = await Promise.all([
    getVoteState(issue.id, viewer?.id ?? null),
    isFollowing(issue.id, viewer?.id ?? null),
    listComments(issue.id, viewer?.id ?? null),
    viewer ? canReviewIssue(issue, viewer) : false,
  ]);
  const officialLabel = `Official · ${issue.city}`;

  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm text-muted-foreground">
            {formatReference(issue.referenceNumber)}
          </span>
          <StatusBadge status={issue.status} />
          <PriorityBadge priority={issue.priority} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          {issue.title}
        </h1>

        <div className="flex flex-wrap items-start gap-2">
          <UpvoteButton
            issueId={issue.id}
            status={issue.status}
            initialState={voteState}
            signedIn={viewer !== null}
          />

          <FollowButton
            issueId={issue.id}
            initialFollowing={followState}
            signedIn={viewer !== null}
          />
        </div>
      </header>

      <StatusNotice issue={issue} isReporter={isReporter} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          <IssuePhotos photos={issue.images} title={issue.title} />

          <Section title="Description">
            <p className="whitespace-pre-line text-pretty">
              {issue.description}
            </p>
            {issue.remarks && (
              <p className="mt-3 text-sm whitespace-pre-line text-muted-foreground">
                <span className="font-medium text-foreground">
                  Reporter&apos;s notes:{" "}
                </span>
                {issue.remarks}
              </p>
            )}
          </Section>

          <Section title="Status timeline">
            <IssueTimeline updates={issue.updates} />
          </Section>

          <Section title="Comments">
            <CommentList
              comments={comments}
              officialLabel={officialLabel}
              signedIn={viewer !== null}
            />
            <CommentForm
              issueId={issue.id}
              signedIn={viewer !== null}
              open={isCommentable(issue.status)}
              shownAs={postsAsOfficial ? officialLabel : "Citizen"}
            />
          </Section>
        </div>

        <aside className="space-y-4" aria-label="Report details">
          <IssueLocationMap
            position={{ latitude: issue.latitude, longitude: issue.longitude }}
          />
          <dl className="space-y-3 rounded-xl border bg-surface p-4 text-sm">
            <Detail icon={MapPin} label="Location">
              {formatLocation(issue)}
              {issue.landmark && (
                <span className="block text-muted-foreground">
                  Near {issue.landmark}
                </span>
              )}
              <a
                href={`https://www.openstreetmap.org/?mlat=${issue.latitude}&mlon=${issue.longitude}#map=18/${issue.latitude}/${issue.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Open in OpenStreetMap{" "}
                <ExternalLink className="size-3" aria-hidden />
              </a>
            </Detail>
            <Detail label="Category">
              <CategoryBadge
                name={issue.category.name}
                icon={issue.category.icon}
              />
            </Detail>
            <Detail icon={Building2} label="Responsible authority">
              {issue.jurisdiction?.name ??
                "No participating authority for this area yet"}
              {issue.assignedDepartment && (
                <span className="block text-muted-foreground">
                  {issue.assignedDepartment.name}
                </span>
              )}
            </Detail>
            <Detail icon={CalendarDays} label="Reported">
              {formatDate(issue.createdAt)}
              {issue.resolvedAt && (
                <span className="block text-muted-foreground">
                  Resolved {formatDate(issue.resolvedAt)}
                </span>
              )}
            </Detail>
            <Detail label="Community">
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="size-3.5" aria-hidden />{" "}
                {issue.commentCount}{" "}
                {issue.commentCount === 1 ? "comment" : "comments"}
              </span>
            </Detail>
          </dl>
        </aside>
      </div>
    </article>
  );
}

/** Explains statuses that need context: not public yet, or rejected. */
function StatusNotice({
  issue,
  isReporter,
}: {
  issue: IssueDetail;
  isReporter: boolean;
}) {
  if (issue.status === IssueStatus.PENDING_VERIFICATION) {
    return (
      <Alert>
        <Clock aria-hidden />
        <AlertTitle>Awaiting verification</AlertTitle>
        <AlertDescription>
          {isReporter
            ? "Thanks for reporting! Only you and officials can see this page until an official verifies it."
            : "This report isn't public yet. You can see it because you review reports for this area."}
        </AlertDescription>
      </Alert>
    );
  }

  if (issue.status === IssueStatus.REJECTED) {
    const rejection = issue.updates.findLast(
      (update) => update.newStatus === IssueStatus.REJECTED,
    );
    return (
      <Alert variant="destructive">
        <XCircle aria-hidden />
        <AlertTitle>
          Rejected
          {issue.rejectionReason &&
            `: ${REJECTION_REASON_LABELS[issue.rejectionReason]}`}
        </AlertTitle>
        {rejection?.remarks && (
          <AlertDescription>{rejection.remarks}</AlertDescription>
        )}
      </Alert>
    );
  }

  return null;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Detail({
  icon: Icon,
  label,
  children,
}: {
  icon?: typeof MapPin;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <dt className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {Icon && <Icon className="size-3.5" aria-hidden />}
        {label}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

function IssueSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading report">
      <div className="space-y-3">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-9 w-3/4" />
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="aspect-video rounded-xl" />
        <Skeleton className="aspect-4/3 rounded-xl" />
      </div>
    </div>
  );
}
