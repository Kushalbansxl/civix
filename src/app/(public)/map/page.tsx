import type { Metadata } from "next";
import { IssuesMap } from "@/components/map/issues-map";
import { PageHeader } from "@/components/shared/page-header";
import { PRIORITY_META, PRIORITY_ORDER } from "@/lib/issues/display";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Map",
  description: "Road problems that still need repair, on a map.",
};

/** The symbols drawn on the pins (see priority-pin-icon.ts, which is browser-only). */
const SYMBOLS = { RED: "!!", YELLOW: "!", GREEN: "•" } as const;

export default function MapPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8 sm:px-6">
      <PageHeader title="Map" description="Verified road problems that still need repair." />
      <ul aria-label="What the pins mean" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {PRIORITY_ORDER.map((priority) => (
          <li key={priority} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden
              className={cn(
                "grid size-5 place-items-center rounded-full text-xs font-bold text-white",
                PRIORITY_META[priority].dotClassName,
              )}
            >
              {SYMBOLS[priority]}
            </span>
            {PRIORITY_META[priority].label}
          </li>
        ))}
      </ul>
      <IssuesMap />
    </main>
  );
}
