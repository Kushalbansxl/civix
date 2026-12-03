import { NotFoundState } from "@/components/shared/not-found-state";

/**
 * notFound() called by an admin page (e.g. a report outside the official's
 * area). The admin layout already provides the sidebar, top bar and <main>;
 * without this file the root not-found page would add the PUBLIC header and
 * footer inside the dashboard.
 */
export default function AdminNotFound() {
  return <NotFoundState title="Report not found" description="It may not exist, or it's outside your area." />;
}
