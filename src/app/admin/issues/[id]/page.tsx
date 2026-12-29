import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { AssignAuthorityForm } from "@/components/admin/assign-authority-form";
import { ReviewPanel } from "@/components/admin/review-panel";
import { CategoryBadge } from "@/components/issues/category-badge";
import { IssuePhotos } from "@/components/issues/issue-photos";
import { IssueTimeline } from "@/components/issues/issue-timeline";
import { PriorityBadge } from "@/components/issues/priority-badge";
import { StatusBadge } from "@/components/issues/status-badge";
import { IssueLocationMap } from "@/components/map/issue-location-map";
import { IssueStatus } from "@/generated/prisma/enums";
import { formatDate, formatLocation, formatReference } from "@/lib/issues/format";
import { requirePermission } from "@/server/auth/session";
import { listJurisdictions } from "@/server/services/jurisdictions";
import { getIssueForReview } from "@/server/services/review";

export const metadata: Metadata = { title: "Review report" };

/**
 * /admin/issues/[id]: one report, for the official responsible for its area.
 * Shows what the public sees plus reviewer-only details, and the actions the
 * workflow allows next. The admin layout already wraps this in <Suspense>.
 */
export default async function ReviewIssuePage({ params }: PageProps<"/admin/issues/[id]">) {
  const reviewer = await requirePermission("issue:review");
  const review = await getIssueForReview((await params).id, reviewer);
  if (!review) notFound();

  const { issue, reporter, assignedDepartmentId, departments } = review;
  // Only admins get here for a report without an authority: officials
  // review the reports of their own.
  const needsAuthority = issue.jurisdiction === null && issue.status !== IssueStatus.REJECTED;
  // Without one there are no departments, so processing can't start (Decision R).
  const blocked =
    needsAuthority && (issue.status === IssueStatus.VERIFIED || issue.status === IssueStatus.REOPENED);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/admin/verification"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Verification queue
        </Link>
        <Link
          href={`/issues/${issue.id}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          Public page <ExternalLink className="size-3.5" aria-hidden />
        </Link>
      </div>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm text-muted-foreground">{formatReference(issue.referenceNumber)}</span>
          <StatusBadge status={issue.status} />
          <PriorityBadge priority={issue.priority} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{issue.title}</h1>
      </header>

      <section aria-labelledby="actions-heading" className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
        <h2 id="actions-heading" className="font-semibold">
          Next step
        </h2>
        {needsAuthority && <AssignAuthorityForm issueId={issue.id} authorities={await listJurisdictions()} />}
        {!blocked && (
          <ReviewPanel
            // A new status or authority remounts the panel, so it starts fresh.
            key={`${issue.status}-${issue.jurisdiction?.id}`}
            issueId={issue.id}
            status={issue.status}
            priority={issue.priority}
            assignedDepartmentId={assignedDepartmentId}
            departments={departments}
          />
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          <IssuePhotos photos={issue.images} title={issue.title} />
          <Block title="Description">
            <p className="whitespace-pre-line text-pretty">{issue.description}</p>
            {issue.remarks && (
              <p className="mt-3 text-sm whitespace-pre-line text-muted-foreground">
                <span className="font-medium text-foreground">Reporter&apos;s notes: </span>
                {issue.remarks}
              </p>
            )}
          </Block>
          <Block title="Status timeline">
            <IssueTimeline updates={issue.updates} />
          </Block>
        </div>

        <aside className="space-y-4" aria-label="Report details">
          <IssueLocationMap position={{ latitude: issue.latitude, longitude: issue.longitude }} />
          <dl className="space-y-3 rounded-xl border bg-surface p-4 text-sm">
            <Item label="Reported by (officials only)">
              {reporter.name}
              <span className="block text-muted-foreground">{reporter.email}</span>
            </Item>
            <Item label="Reported">{formatDate(issue.createdAt)}</Item>
            <Item label="Location">
              {formatLocation(issue)}
              {issue.landmark && <span className="block text-muted-foreground">Near {issue.landmark}</span>}
            </Item>
            <Item label="Category">
              <CategoryBadge name={issue.category.name} icon={issue.category.icon} />
            </Item>
            <Item label="Authority">
              {issue.jurisdiction?.name ?? "None"}
              {issue.assignedDepartment && (
                <span className="block text-muted-foreground">{issue.assignedDepartment.name}</span>
              )}
            </Item>
            <Item label="Community">
              {issue.upvoteCount} upvotes · {issue.commentCount} comments
            </Item>
          </dl>
        </aside>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
