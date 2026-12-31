import type { Metadata } from "next";
import { CircleCheckBig, ClipboardCheck, Construction, HardHat, Siren } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/lib/constants";
import { requirePermission } from "@/server/auth/session";
import { getReviewOverview } from "@/server/services/review";

export const metadata: Metadata = { title: "Overview" };

/** Plural-aware "N report(s)". */
const reports = (n: number) => `${n} ${n === 1 ? "report" : "reports"}`;

/**
 * The official's starting point: what needs attention in their area. Every
 * card links to the list behind its number (same scope, same filter).
 */
export default async function AdminOverviewPage() {
  // Citizens are redirected to /dashboard by this check, server-side.
  const user = await requirePermission("dashboard:access");
  const stats = await getReviewOverview(user);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={<Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>}
        title="Overview"
        description="Reports in your area, and where attention is needed first."
      />

      <section aria-label="Report counts" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Pending verification"
          value={stats.pending}
          icon={ClipboardCheck}
          href="/admin/verification"
          hint={
            stats.oldestPendingDays === null
              ? "Queue is empty"
              : `Oldest waiting ${stats.oldestPendingDays} ${stats.oldestPendingDays === 1 ? "day" : "days"}`
          }
        />
        <StatCard
          label="Red alerts"
          value={stats.redTotal}
          icon={Siren}
          href="/admin/issues?priority=RED"
          hint={`${reports(stats.redOpen)} not yet resolved`}
          tone={stats.redOpen > 0 ? "danger" : "default"}
        />
        <StatCard
          label="Under process"
          value={stats.underProcess}
          icon={Construction}
          href="/admin/issues?status=UNDER_PROCESS"
        />
        <StatCard
          label="Work in progress"
          value={stats.workInProgress}
          icon={HardHat}
          href="/admin/issues?status=WORK_IN_PROGRESS"
        />
        <StatCard
          label="Resolved"
          value={stats.resolved}
          icon={CircleCheckBig}
          href="/admin/issues?status=RESOLVED"
          hint={`${stats.resolvedRecently} in the last 30 days`}
        />
      </section>
    </div>
  );
}
