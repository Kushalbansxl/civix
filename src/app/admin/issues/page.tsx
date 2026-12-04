import type { Metadata } from "next";
import { ListTodo, SearchX } from "lucide-react";
import { AdminIssueFilters } from "@/components/admin/admin-issue-filters";
import { IssueListItem } from "@/components/issues/issue-list-item";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { adminIssuesHref } from "@/lib/admin/admin-issues-url";
import { adminIssuesQuerySchema } from "@/lib/validations/admin-issues";
import { requirePermission } from "@/server/auth/session";
import { listIssuesForReview } from "@/server/services/review";

export const metadata: Metadata = { title: "All reports" };

/**
 * /admin/issues: every report in the reviewer's area, any status.
 * The admin layout already wraps this page in <Suspense>.
 */
export default async function AdminIssuesPage({ searchParams }: PageProps<"/admin/issues">) {
  const reviewer = await requirePermission("issue:review");
  const query = adminIssuesQuerySchema.parse(await searchParams);
  const { issues, total, page, pageCount } = await listIssuesForReview(reviewer, query);
  const hasFilters = Boolean(query.q || query.status || query.priority);

  return (
    <div className="space-y-6">
      <PageHeader title="All reports" description="Every report in your area, in any status." />
      <AdminIssueFilters key={JSON.stringify(query)} query={query} />

      {issues.length === 0 ? (
        <EmptyState
          icon={hasFilters ? SearchX : ListTodo}
          title={hasFilters ? "No reports match your filters" : "No reports in your area yet"}
        />
      ) : (
        <section aria-label="Reports" className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {total} {total === 1 ? "report" : "reports"}
          </p>
          <ul className="space-y-3">
            {issues.map((issue) => (
              <li key={issue.id}>
                <IssueListItem issue={issue} href={`/admin/issues/${issue.id}`} />
              </li>
            ))}
          </ul>
          <Pagination page={page} pageCount={pageCount} hrefFor={(target) => adminIssuesHref(query, target)} />
        </section>
      )}
    </div>
  );
}
