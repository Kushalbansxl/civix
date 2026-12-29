import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { AUDIT_ACTION_LABELS } from "@/lib/constants";
import { requirePermission } from "@/server/auth/session";
import { listAuditLog } from "@/server/services/audit";
import { formatDate } from "@/lib/issues/format";

export const metadata: Metadata = { title: "Audit Log" };

/** Every Change and its detail. */
export default async function AuditLogPage() {
  await requirePermission("audit:view");
  const auditLogs = await listAuditLog();

  return (
    <div className="space-y-6">
      <PageHeader title="Audit Log" description="Who changed what, and when" />
      <ul className="space-y-3">
        {auditLogs.map((auditLog) => (
          <li key={auditLog.id} className="rounded-xl border bg-surface p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="mt-1 text-sm">
                {AUDIT_ACTION_LABELS[auditLog.action] ?? auditLog.action}

                <Badge className="ml-2" variant="outline">
                  {formatDate(auditLog.createdAt)}
                </Badge>
              </p>
            </div>

            <p>{auditLog.performedBy?.name ?? "Deleted user"}</p>¸
          </li>
        ))}
      </ul>
    </div>
  );
}
