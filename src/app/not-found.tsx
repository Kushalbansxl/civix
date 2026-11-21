import Link from "next/link";
import { Compass, MapPinOff } from "lucide-react";
import { SiteShell } from "@/components/layout/site-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <SiteShell>
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-16 sm:px-6">
        <EmptyState
          icon={MapPinOff}
          title="We couldn't find that page"
          description="The link may be broken, or the page may not exist yet."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href="/">Go home</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/issues">
                  <Compass aria-hidden /> Explore reports
                </Link>
              </Button>
            </div>
          }
          className="w-full py-16"
        />
      </main>
    </SiteShell>
  );
}
