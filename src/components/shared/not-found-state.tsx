import Link from "next/link";
import { Compass, MapPinOff } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

type NotFoundStateProps = { title?: string; description?: string };

/**
 * The body of a "not found" page, WITHOUT header/footer. Each not-found.tsx
 * decides whether it needs the site shell around it (see app/not-found.tsx).
 */
export function NotFoundState({
  title = "We couldn't find that page",
  description = "The link may be broken, or the page may not exist yet.",
}: NotFoundStateProps) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-16 sm:px-6">
      <EmptyState
        icon={MapPinOff}
        title={title}
        description={description}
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
  );
}
