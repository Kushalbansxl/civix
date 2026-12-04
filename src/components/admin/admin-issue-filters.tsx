"use client";

import Form from "next/form";
import Link from "next/link";
import type { ChangeEvent, ComponentProps } from "react";
import { Search } from "lucide-react";
import { IssueStatus } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PRIORITY_META, PRIORITY_ORDER, STATUS_META } from "@/lib/issues/display";
import { cn } from "@/lib/utils";
import type { AdminIssuesQuery } from "@/lib/validations/admin-issues";

const SORT_LABELS: Record<AdminIssuesQuery["sort"], string> = {
  urgent: "Most urgent first",
  oldest: "Oldest first",
  newest: "Newest first",
};

/**
 * Search + filters for /admin/issues. A plain GET form, like Explore's
 * filter bar: the URL holds the filters and the server page reads them.
 */
export function AdminIssueFilters({ query }: { query: AdminIssuesQuery }) {
  const submitOnChange = (event: ChangeEvent<HTMLSelectElement>) => event.currentTarget.form?.requestSubmit();
  const hasFilters = Boolean(query.q || query.status || query.priority);

  return (
    <Form action="/admin/issues" scroll={false} role="search" className="space-y-3">
      <div className="flex gap-2">
        <Input
          type="search"
          name="q"
          defaultValue={query.q}
          placeholder="Search by reference (CVX-00031), title or area"
          aria-label="Search reports"
          className="h-9"
        />
        <Button type="submit" className="h-9">
          <Search aria-hidden /> Search
        </Button>
        {hasFilters && (
          <Button asChild variant="ghost" className="h-9">
            <Link href="/admin/issues">Clear</Link>
          </Button>
        )}
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <FilterSelect name="status" label="Status" defaultValue={query.status ?? ""} onChange={submitOnChange}>
          <option value="">All statuses</option>
          {Object.values(IssueStatus).map((status) => (
            <option key={status} value={status}>
              {STATUS_META[status].label}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect name="priority" label="Priority" defaultValue={query.priority ?? ""} onChange={submitOnChange}>
          <option value="">All priorities</option>
          {PRIORITY_ORDER.map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_META[priority].label}
            </option>
          ))}
          <option value="NONE">Not yet assessed</option>
        </FilterSelect>
        <FilterSelect name="sort" label="Sort" defaultValue={query.sort} onChange={submitOnChange}>
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>
      </div>
    </Form>
  );
}

function FilterSelect({ label, className, ...props }: ComponentProps<"select"> & { label: string }) {
  return (
    <select
      aria-label={label}
      className={cn(
        "h-9 w-full min-w-0 rounded-lg border border-input bg-surface px-2.5 text-sm outline-none",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
      {...props}
    />
  );
}
