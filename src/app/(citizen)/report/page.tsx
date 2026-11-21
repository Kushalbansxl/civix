import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ReportForm } from "@/components/report/report-form";
import { requirePermission } from "@/server/auth/session";
import { listActiveCategories } from "@/server/services/issues";

export const metadata: Metadata = { title: "Report an issue" };

export default async function ReportPage() {
  await requirePermission("issue:create");
  const categories = await listActiveCategories();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Report a road issue"
        description="Add photos, say what's wrong and pin the exact spot. It takes about a minute."
      />
      <ReportForm categories={categories} />
    </div>
  );
}
