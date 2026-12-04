import type { AdminIssuesQuery } from "@/lib/validations/admin-issues";

/** An /admin/issues link for `query` on `page`, leaving out empty and default values. */
export function adminIssuesHref(query: AdminIssuesQuery, page: number): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.priority) params.set("priority", query.priority);
  if (query.sort !== "urgent") params.set("sort", query.sort);
  if (page > 1) params.set("page", String(page));

  const search = params.toString();
  return search ? `/admin/issues?${search}` : "/admin/issues";
}
