"use client";

import Form from "next/form";
import Link from "next/link";
import type { ChangeEvent, ComponentProps } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STATUS_META } from "@/lib/issues/display";
import { cn } from "@/lib/utils";
import {
  PUBLIC_FILTER_STATUSES,
  type ExploreQuery,
} from "@/lib/validations/explore";


type ExploreFiltersProps = {
  /** The filters currently in the URL (already validated on the server). */
  query: ExploreQuery;
  categories: { slug: string; name: string }[];
  cities: string[];
};

const SORT_LABELS: Record<ExploreQuery["sort"], string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  "most-upvoted": "Most upvoted",
};

/**
 * Search + filters for /issues. It's a plain GET form: on submit the browser
 * turns each field's `name` and value into the URL (?q=…&status=…), and
 * next/form makes that a client-side navigation. The server page then reads
 * the new URL and renders the matching results. No React state needed.
 */

export function ExploreFilters({
  query,
  categories,
  cities,
}: ExploreFiltersProps) {
  // Dropdowns apply immediately; the search box waits for Enter / the button.
  const submitOnChange = (event: ChangeEvent<HTMLSelectElement>) =>
    event.currentTarget.form?.requestSubmit();

  const hasFilters = Boolean(
    query.q || query.status || query.category || query.city,
  );

  return (
    <Form action="/issues" scroll={false} role="search" className="space-y-3">
      <div className="flex gap-2">
        <Input
          type="search"
          name="q"
          defaultValue={query.q}
          placeholder="Search by problem, street or area"
          aria-label="Search reports"
          className="h-9"
        />
        <Button type="submit" className="h-9">
          <Search aria-hidden /> Search
        </Button>

        {hasFilters && (
          <Button asChild variant="ghost" className="h-9">
            <Link href="/issues">
            Clear
            </Link>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <FilterSelect
          name="status"
          label="Status"
          defaultValue={query.status ?? ""}
          onChange={submitOnChange}
        >
          <option value="">All statuses</option>
          {PUBLIC_FILTER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_META[status].label}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect
          name="category"
          label="Category"
          defaultValue={query.category ?? ""}
          onChange={submitOnChange}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.slug} value={category.slug}>
              {category.name}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect
          name="city"
          label="City"
          defaultValue={query.city ?? ""}
          onChange={submitOnChange}
        >
          <option value="">All cities</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect
          name="sort"
          label="Sort"
          defaultValue={query.sort}
          onChange={submitOnChange}
        >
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

/**
 * A native <select> styled like our inputs. Native (not a custom dropdown)
 * because it submits with the form for free, works with the keyboard and
 * screen readers, and opens the phone's own picker on mobile.
 */
function FilterSelect({
  label,
  className,
  ...props
}: ComponentProps<"select"> & { label: string }) {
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
