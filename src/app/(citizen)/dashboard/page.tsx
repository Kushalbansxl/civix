import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Camera, ListChecks, Map } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

const actions = [
  { href: "/report", icon: Camera, title: "Report an issue", description: "Photograph road damage and pin its exact location." },
  { href: "/issues", icon: Map, title: "Explore nearby", description: "See what's already been reported and add your vote." },
  { href: "/my-reports", icon: ListChecks, title: "Track my reports", description: "Follow each report from submission to repair." },
];

export default async function DashboardPage() {
  const user = await requireUser();
  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Hi, {firstName}</h1>
          <p className="text-muted-foreground">Spotted a damaged road? Report it in under a minute.</p>
        </div>
        <Button asChild size="lg">
          <Link href="/report">
            <Camera aria-hidden /> Report an issue
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {actions.map(({ href, icon: Icon, title, description }) => (
          <Link key={href} href={href} className="group rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Card className="h-full transition-colors group-hover:border-primary/30 group-hover:bg-muted/40">
              <CardHeader>
                <span className="mb-2 grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden />
                </span>
                <CardTitle className="flex items-center gap-1">
                  {title}
                  <ArrowRight className="size-4 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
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
