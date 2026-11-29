import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Compass, FileQuestion, SearchX } from "lucide-react";
import { ExploreFilters } from "@/components/issues/explore-filters";
import { IssueListItem } from "@/components/issues/issue-list-item";
import { ExplorePagination } from "@/components/issues/explore-pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { exploreHref } from "@/lib/issues/explore-url";
import {
  exploreQuerySchema,
  type ExploreQuery,
} from "@/lib/validations/explore";
import {
  listActiveCategories,
  listJurisdictionCities,
  listPublicIssues,
} from "@/server/services/issues";


export const metadata: Metadata = { title: "Explore reports" };

/**
 * Public list of road issues: /issues?q=&status=&category=&city=&sort=&page=
 *
 * The header is static and shows instantly; the filters and results depend
 * on the URL, so they render inside <Suspense> and stream in when ready.
 */
export default function IssuesPage({ searchParams }: PageProps<"/issues">) {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Explore reports"
        description="Verified road problems reported by citizens, and where each one stands."
      />
      <Suspense fallback={<ResultsSkeleton />}>
        <ExploreContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ExploreContent({
  searchParams,
}: {
  searchParams: PageProps<"/issues">["searchParams"];
}) {
  // Reports change constantly, so always read them live, at request time
  // (otherwise Next.js may try to render this ahead of time, e.g. on prefetch).
  await connection();
  // The URL is user input: validate it (bad values fall back to defaults).
  const query = exploreQuerySchema.parse(await searchParams);
  const [{ issues, total, pageCount }, categories, cities] = await Promise.all([
    listPublicIssues(query),
    listActiveCategories(),
    listJurisdictionCities(),
  ]);

  return (
    <div className="space-y-6">
      {/* key: a new URL remounts the form, so its fields always show the URL's
          values (e.g. after "Clear filters" or the browser's back button). */}
      <ExploreFilters
        key={JSON.stringify(query)}
        query={query}
        categories={categories}
        cities={cities}
      />
      <ExploreResults
        query={query}
        issues={issues}
        total={total}
        pageCount={pageCount}
      />
    </div>
  );
}

type ExploreResultsProps = {
  query: ExploreQuery;
  issues: Awaited<ReturnType<typeof listPublicIssues>>["issues"];
  total: number;
  pageCount: number;
};

function ExploreResults({
  query,
  issues,
  total,
  pageCount,
}: ExploreResultsProps) {
  const hasFilters = Boolean(
    query.q || query.status || query.category || query.city,
  );

  if (issues.length === 0) {
    if (query.page > 1) {
      return (
        <EmptyState
          icon={FileQuestion}
          title="This page doesn't exist"
          description="There aren't that many pages of reports. Go back to the first page."
          action={
            <Button asChild variant="outline">
              <Link href={exploreHref(query, 1)}>Back</Link>
            </Button>
          }
        />
      );
    }

    return hasFilters ? (
      <EmptyState
        icon={SearchX}
        title="No reports match your filters"
        description="Try a different search, or clear the filters to see every report."
        action={
          <Button asChild variant="outline">
            <Link href="/issues">Clear filters</Link>
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={Compass}
        title="No verified reports yet"
        description="New reports appear here once an official has verified them."
      />
    );
  }

  return (
    <section aria-label="Reports" className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {total} {total === 1 ? "report" : "reports"}
      </p>
      <ul className="space-y-3">
        {issues.map((issue) => (
          <li key={issue.id}>
            <IssueListItem issue={issue} />
          </li>
        ))}
      </ul>
      <ExplorePagination
        query={query}
        page={query.page}
        pageCount={pageCount}
      />
    </section>
  );
}

function ResultsSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading reports">
      <Skeleton className="h-9 rounded-lg" />
      <Skeleton className="mb-6 h-9 rounded-lg" />
      <Skeleton className="h-4 w-24" />
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-28 rounded-xl" />
      ))}
    </div>
  );
}
