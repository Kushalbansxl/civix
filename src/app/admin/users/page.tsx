import type { Metadata } from "next";
import { CreateStaffForm } from "@/components/admin/create-staff-form";
import { HandOverForm } from "@/components/admin/hand-over-form";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/lib/constants";
import { requirePermission } from "@/server/auth/session";
import { listAssignableDepartments, listStaff } from "@/server/services/staff";

export const metadata: Metadata = { title: "Users & officials" };

/** Every official and admin account. Accounts belong to positions, not people. */
export default async function UsersPage() {
  const admin = await requirePermission("users:manage");
  const [staff, departments] = await Promise.all([listStaff(admin), listAssignableDepartments(admin)]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & officials"
        description="Accounts that can review reports or manage Civix."
      />

      <CreateStaffForm departments={departments} />

      <ul className="space-y-3">
        {staff.map((account) => {
          // Admins have no department, so this can be undefined.
          const department = account.departments[0]?.department;

          return (
            <li key={account.id} className="rounded-xl border bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{account.name}</p>
                <Badge variant="secondary">{ROLE_LABELS[account.role]}</Badge>
                {account.mustChangePassword && <Badge variant="outline">Temporary password</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">{account.email}</p>
              {department && (
                <p className="mt-1 text-sm">
                  {department.name} · {department.jurisdiction.name}
                </p>
              )}
              {/* Decision A3: another admin has to hand over your own account. */}
              {account.id !== admin.id && (
                <div className="mt-3">
                  <HandOverForm userId={account.id} name={account.name} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
