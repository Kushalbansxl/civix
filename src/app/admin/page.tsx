import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/constants";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Government dashboard" };

export default async function AdminOverviewPage() {
  // Citizens are redirected to /dashboard by this check, server-side.
  const user = await requirePermission("dashboard:access");

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Government dashboard</h1>
        <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
      </div>
      <Card>
        <CardHeader>
          <span className="mb-2 grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
            <ShieldCheck className="size-4" aria-hidden />
          </span>
          <CardTitle>Access confirmed</CardTitle>
          <CardDescription>
            Report queues, verification and analytics will appear here in Phase 4.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
