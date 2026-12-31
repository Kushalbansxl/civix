import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CircleCheckBig,
  ClipboardCheck,
  HardHat,
  ListChecks,
  Map,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUser } from "@/server/auth/session";
import { getMyReportStats } from "@/server/services/dashboard";
import { StatCard } from "@/components/shared/stat-card";

export const metadata: Metadata = { title: "Dashboard" };

const actions = [
  {
    href: "/report",
    icon: Camera,
    title: "Report an issue",
    description: "Photograph road damage and pin its exact location.",
  },
  {
    href: "/issues",
    icon: Map,
    title: "Explore nearby",
    description: "See what's already been reported and add your vote.",
  },
  {
    href: "/my-reports",
    icon: ListChecks,
    title: "Track my reports",
    description: "Follow each report from submission to repair.",
  },
];

export default async function DashboardPage() {
  const user = await requireUser();
  const stats = await getMyReportStats(user.id);
  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Hi, ${firstName}`}
        description="Spotted a damaged road? Report it in under a minute."
        actions={
          <Button asChild size="lg">
            <Link href="/report">
              <Camera aria-hidden /> Report an issue
            </Link>
          </Button>
        }
      />
      <section
        aria-label="My reports in numbers"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard
          label="My reports"
          value={stats.total}
          icon={ListChecks}
          href="/my-reports"
          hint={stats.rejected > 0 ? `${stats.rejected} rejected` : undefined}
        />

        <StatCard
          label="Waiting"
          value={stats.waiting}
          icon={ClipboardCheck}
          href="/my-reports"
        />

        <StatCard
          label="In progress"
          value={stats.active}
          icon={HardHat}
          href="/my-reports"
        />

        <StatCard
          label="Resolved"
          value={stats.resolved}
          icon={CircleCheckBig}
          href="/my-reports"
        />
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        {actions.map(({ href, icon: Icon, title, description }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Card className="h-full bg-surface transition-colors group-hover:border-primary/30 group-hover:bg-muted/40">
              <CardHeader>
                <span className="mb-2 grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden />
                </span>
                <CardTitle className="flex items-center gap-1">
                  {title}
                  <ArrowRight
                    className="size-4 opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden
                  />
                </CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
