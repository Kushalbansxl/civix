import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SiteHeader } from "@/components/layout/site-header";

// Placeholder shell; the full dashboard layout (sidebar, etc.) comes in Phase 4.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
    </>
  );
}
