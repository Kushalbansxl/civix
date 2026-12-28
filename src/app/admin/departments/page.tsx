import type { Metadata } from "next";
import { ActiveToggle } from "@/components/admin/active-toggle";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { requirePermission } from "@/server/auth/session";
import { listDepartments } from "@/server/services/departments";
import { setDepartmentActiveAction } from "./actions";

export const metadata: Metadata = { title: "Departments" };

/** Every department, its authority, and how much depends on it. */
export default async function DepartmentsPage() {
  await requirePermission("departments:manage");
  const departments = await listDepartments();

  return (
    <div className="space-y-6">
      
      <PageHeader title="Departments" description="Who handles reports in each area" />
      <ul className="space-y-3">
        {departments.map((department) => (
          <li key={department.id} className="rounded-xl border bg-surface p-4">
            <p className="font-medium">{department.name}</p>
            <p className="text-sm text-muted-foreground">{department.jurisdiction.name}</p>

            {department._count && (
              <p className="mt-1 text-sm">
                {department._count.members === 1 ? `${department._count.members} official`: `${department._count.members} officials`}  ·{" "}
                {department._count.assignedIssues} reports
              </p>
            )}

            {!department.isActive && <Badge variant="outline">Inactive</Badge>}
            <div className="mt-3">
              <ActiveToggle
                name={department.name}
                isActive={department.isActive}
                action={setDepartmentActiveAction.bind(null, department.id)}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
