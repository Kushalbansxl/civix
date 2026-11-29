import type { ExploreQuery } from "@/lib/validations/explore";

/**
 * Builds an /issues link for `query` on `page`, keeping the current filters.
 * Empty and default values are left out, so URLs stay clean.
 */
export function exploreHref(query: ExploreQuery, page: number): string {
  const params = new URLSearchParams();

  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.category) params.set("category", query.category);
  if (query.city) params.set("city", query.city);

  if (query.sort !== "newest") params.set("sort", query.sort);
  if (page > 1) params.set("page", String(page));

  const search = params.toString();
  return search ? `/issues?${search}` : "/issues";
}
