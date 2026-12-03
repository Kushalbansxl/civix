import { SiteShell } from "@/components/layout/site-shell";
import { NotFoundState } from "@/components/shared/not-found-state";

/**
 * URLs that match no route at all (e.g. /xyz). No group layout wraps these,
 * so this page brings its own header and footer.
 */
export default function NotFound() {
  return (
    <SiteShell>
      <main className="flex flex-1 flex-col">
        <NotFoundState />
      </main>
    </SiteShell>
  );
}
