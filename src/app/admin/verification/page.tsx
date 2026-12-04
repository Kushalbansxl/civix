import type { Metadata } from "next";
import { ClipboardCheck } from "lucide-react";
import { IssueListItem } from "@/components/issues/issue-list-item";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { requirePermission } from "@/server/auth/session";
import { listVerificationQueue } from "@/server/services/review";

export const metadata: Metadata = { title: "Pending verification" };

export default async function VerificationQueuePage() {
  const reviewer = await requirePermission("issue:review");

  const { issues, total } = await listVerificationQueue(reviewer, 1);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pending verification"
        description={
          total === 1
            ? `${total} report waiting, oldest first.`
            : `${total} reports waiting, oldest first.`
        }
      />

      {issues.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="All caught up"
          description="No reports are waiting for verification in your area."
        />
      ) : (
        <ul className="space-y-3">
          {issues.map((issue) => (
            <li key={issue.id}>
              <IssueListItem issue={issue} href={`/admin/issues/${issue.id}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
