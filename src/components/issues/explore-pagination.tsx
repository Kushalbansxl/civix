import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exploreHref } from "@/lib/issues/explore-url";
import type { ExploreQuery } from "@/lib/validations/explore";

type ExplorePaginationProps = {
  query: ExploreQuery;
  page: number;
  pageCount: number;
};

/** Previous / Next links for the Explore list. Keeps the current filters. */
export function ExplorePagination({
  query,
  page,
  pageCount,
}: ExplorePaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-2 pt-2"
    >
      {page > 1 ? (
        <Button asChild variant="outline">
          <Link href={exploreHref(query, page - 1)}>
            <ChevronLeft aria-hidden /> Previous
          </Link>
        </Button>
      ) : (
        <Button variant="outline" disabled>
          <ChevronLeft aria-hidden />
          Previous
        </Button>
      )}

      <p className="text-sm text-muted-foreground">
        Page {page} of {pageCount}
      </p>

      {page < pageCount ? (
        <Button asChild variant="outline">
          <Link href={exploreHref(query, page + 1)}>
            Next
            <ChevronRight aria-hidden />
          </Link>
        </Button>
      ) : (
        <Button variant="outline" disabled>
          Next
          <ChevronRight aria-hidden />
        </Button>
      )}
    </nav>
  );
}
