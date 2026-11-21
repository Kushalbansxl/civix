import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/lib/constants";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  // Citizens are redirected to /dashboard by this check, server-side.
  const user = await requirePermission("dashboard:access");

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={<Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>}
        title="Overview"
        description="Reports in your jurisdiction, their status and where urgent attention is needed."
      />
      <EmptyState
        icon={Inbox}
        title="No reports to review yet"
        description="Statistics, the verification queue and priority alerts will appear here once citizens start submitting reports."
      />
    </div>
  );
}
