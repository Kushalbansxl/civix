import type { Metadata } from "next";
import Link from "next/link";
import { Camera, CircleCheckBig, ListChecks } from "lucide-react";
import { IssueListItem } from "@/components/issues/issue-list-item";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/server/auth/session";
import { listIssuesByReporter } from "@/server/services/issues";

export const metadata: Metadata = { title: "My reports" };

export default async function MyReportsPage({ searchParams }: PageProps<"/my-reports">) {
  const user = await requireUser();
  const [{ submitted }, issues] = await Promise.all([searchParams, listIssuesByReporter(user.id)]);
  const submittedRef = typeof submitted === "string" && /^CVX-\d+$/.test(submitted) ? submitted : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="My reports"
        description="Everything you've reported, and where each one stands."
        actions={
          <Button asChild>
            <Link href="/report">
              <Camera aria-hidden /> New report
            </Link>
          </Button>
        }
      />

      {submittedRef && (
        <Alert className="border-teal-200 bg-teal-50 text-teal-900 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-100">
          <CircleCheckBig aria-hidden />
          <AlertTitle>Report {submittedRef} submitted</AlertTitle>
          <AlertDescription className="text-teal-800 dark:text-teal-200">
            It&apos;s now pending verification. You&apos;ll be notified as its status changes.
          </AlertDescription>
        </Alert>
      )}

      {issues.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="You haven't reported anything yet"
          description="Spotted a pothole or damaged road? Report it and track it until it's fixed."
          action={
            <Button asChild>
              <Link href="/report">
                <Camera aria-hidden /> Report an issue
              </Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {issues.map((issue) => (
            <li key={issue.id}>
              <IssueListItem issue={issue} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
