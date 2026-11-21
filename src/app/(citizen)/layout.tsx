import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SiteShell } from "@/components/layout/site-shell";

/**
 * Signed-in citizen area. The layout is NOT the security boundary (layouts
 * don't re-run on every navigation); each page calls requireUser() itself.
 */
export default function CitizenLayout({ children }: LayoutProps<"/">) {
  return (
    <SiteShell>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
    </SiteShell>
  );
}
