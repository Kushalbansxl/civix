import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Building2, ShieldCheck, UserRound, type LucideIcon } from "lucide-react";
import { DemoSignInButton } from "@/components/auth/demo-sign-in-button";
import { PageHeader } from "@/components/shared/page-header";
import type { DemoRole } from "@/lib/demo";
import { env } from "@/server/env";

export const metadata: Metadata = { title: "Try the demo" };

const VIEWS: { role: DemoRole; icon: LucideIcon; title: string; description: string; label: string }[] = [
  {
    role: "CITIZEN",
    icon: UserRound,
    title: "Citizen",
    description: "Report a damaged road with a photo and its place on the map, follow reports, and comment.",
    label: "Try as citizen",
  },
  {
    role: "OFFICIAL",
    icon: Building2,
    title: "Official",
    description: "Verify the reports of one city, set their priority, and lead them from repair to resolved.",
    label: "Try as official",
  },
  {
    role: "ADMIN",
    icon: ShieldCheck,
    title: "Admin",
    description: "Manage accounts, departments and categories, review flagged comments, and read the audit log.",
    label: "Try as admin",
  },
];

export default function DemoPage() {
  if (!env.DEMO_MODE) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-12 sm:px-6">
      <PageHeader
        title="How do you want to see Civix?"
        description="No account needed, and you can switch at any time. Other visitors use the same accounts, so please don't enter anything personal."
      />
      <ul className="grid gap-4 md:grid-cols-3">
        {VIEWS.map(({ role, icon: Icon, title, description, label }) => (
          <li key={role} className="flex flex-col gap-3 rounded-xl border bg-surface p-5">
            <Icon className="size-6 text-primary" aria-hidden />
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="flex-1 text-sm text-muted-foreground">{description}</p>
            <DemoSignInButton role={role} label={label} />
          </li>
        ))}
      </ul>
    </main>
  );
}
