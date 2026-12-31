"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { MAP_PIN_LIMIT, type MapBounds } from "@/lib/validations/map";
import type { MapPin } from "@/server/services/issues";
import { MapIssueCard } from "./map-issue-card";

// Leaflet touches `window`, so the map is loaded only in the browser.
const LeafletIssuesMap = dynamic(() => import("./leaflet-issues-map"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

type MapData = { pins: MapPin[]; truncated: boolean };

/** The public map: asks for the reports in view each time the user stops moving it. */
export function IssuesMap() {
  const [data, setData] = useState<MapData>({ pins: [], truncated: false });
  const [selected, setSelected] = useState<MapPin | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const requestRef = useRef<AbortController | null>(null);

  const load = useCallback(async (bounds: MapBounds) => {
    // Moved again before the answer came? Drop the old question.
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setStatus("loading");

    try {
      const params = new URLSearchParams(
        Object.entries(bounds).map(([key, value]) => [key, value.toFixed(5)]),
      );
      const response = await fetch(`/api/issues/map?${params}`, {
        signal: controller.signal,
      });
      if (!response.ok)
        throw new Error(`Map request failed: ${response.status}`);
      setData((await response.json()) as MapData);
      setStatus("ready");
    } catch {
      if (!controller.signal.aborted) setStatus("failed"); // keep the pins we have
    }
  }, []);

  useEffect(() => () => requestRef.current?.abort(), []);

  const message =
    status === "failed"
      ? "Couldn't load the reports here. Move the map to try again."
      : status === "loading"
        ? "Loading reports…"
        : data.truncated
          ? `Showing the ${MAP_PIN_LIMIT} most urgent. Zoom in to see all.`
          : `${data.pins.length} ${data.pins.length === 1 ? "report" : "reports"} in view`;

  return (
    <div className="space-y-2">
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
      {/* `isolate` keeps Leaflet's high z-index layers below our sticky header. */}
      <div className="relative isolate h-[70svh] min-h-80 overflow-hidden rounded-xl border bg-muted">
        <LeafletIssuesMap
          pins={data.pins}
          onBoundsChange={load}
          onSelect={setSelected}
        />
        {selected && (
          <div className="absolute inset-x-3 bottom-6 z-[1000] mx-auto max-w-sm rounded-xl border bg-surface p-3 shadow-lg">
            <MapIssueCard pin={selected} onClose={() => setSelected(null)} />
          </div>
        )}
      </div>
    </div>
  );
}
