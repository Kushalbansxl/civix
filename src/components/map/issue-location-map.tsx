"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { LatLng } from "@/lib/geo";

// Leaflet touches `window`, so the map is loaded only in the browser.
const LeafletStaticMap = dynamic(() => import("./leaflet-static-map"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

/** Where an issue is: a small read-only map with its pin. */
export function IssueLocationMap({ position }: { position: LatLng }) {
  return (
    // `isolate` keeps Leaflet's high z-index layers below our sticky header.
    <div className="isolate aspect-4/3 overflow-hidden rounded-xl border bg-muted">
      <LeafletStaticMap position={position} />
    </div>
  );
}
