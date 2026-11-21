"use client";

import dynamic from "next/dynamic";
import { useRef, useState, type FormEvent } from "react";
import { Crosshair, LocateFixed, MapPin, Search, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { LatLng, PlaceSearchResult } from "@/lib/geo";
import { cn } from "@/lib/utils";

// Leaflet touches `window`, so the map is loaded only in the browser.
const LeafletPinMap = dynamic(() => import("./leaflet-pin-map"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

export type LocationSource = "gps" | "map" | "search";

type LocationPickerProps = {
  value: LatLng | null;
  onChange: (position: LatLng, source: LocationSource) => void;
  invalid?: boolean;
};

type GpsState =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "located"; accuracy: number }
  | { status: "error"; message: string };

const GPS_ERRORS: Record<number, string> = {
  1: "Location access is blocked. Search for a place or tap the map to drop a pin instead.",
  2: "Your location isn't available right now. Search for a place or tap the map instead.",
  3: "Finding your location took too long. Try again, or tap the map instead.",
};

export function LocationPicker({ value, onChange, invalid }: LocationPickerProps) {
  const [gps, setGps] = useState<GpsState>({ status: "idle" });
  const [flyToKey, setFlyToKey] = useState(0);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<PlaceSearchResult[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const searchAbort = useRef<AbortController | null>(null);

  function moveTo(position: LatLng, source: LocationSource) {
    onChange(position, source);
    setFlyToKey((key) => key + 1);
  }

  function locate() {
    if (!("geolocation" in navigator)) {
      setGps({ status: "error", message: "This browser can't share your location. Tap the map instead." });
      return;
    }
    setGps({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGps({ status: "located", accuracy: Math.round(position.coords.accuracy) });
        moveTo({ latitude: position.coords.latitude, longitude: position.coords.longitude }, "gps");
      },
      (error) => setGps({ status: "error", message: GPS_ERRORS[error.code] ?? GPS_ERRORS[2] }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (q.length < 3) return;

    searchAbort.current?.abort();
    const controller = new AbortController();
    searchAbort.current = controller;
    setSearching(true);
    setSearchError(null);
    try {
      const response = await fetch(`/api/geocode/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error?.message ?? "Search failed.");
      setResults(body.results);
    } catch (error) {
      if (controller.signal.aborted) return;
      setSearchError(error instanceof Error ? error.message : "Search failed.");
      setResults(null);
    } finally {
      if (!controller.signal.aborted) setSearching(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" variant="outline" onClick={locate} disabled={gps.status === "locating"} className="sm:w-auto">
          {gps.status === "locating" ? <Spinner /> : <LocateFixed aria-hidden />}
          {gps.status === "locating" ? "Finding you…" : "Use my location"}
        </Button>

        {/* A <div> (not <form>) because this sits inside the report form; Enter is handled manually. */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void search(event);
            }}
            placeholder="Search for a street, area or landmark"
            aria-label="Search for a place"
            className="pr-20 pl-8"
          />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={(event) => void search(event)}
            disabled={searching || query.trim().length < 3}
            className="absolute top-1/2 right-1 -translate-y-1/2"
          >
            {searching ? <Spinner /> : "Search"}
          </Button>

          {results && (
            <ul
              className="absolute inset-x-0 top-full z-[1000] mt-1 max-h-64 overflow-auto rounded-lg border bg-popover p-1 shadow-lg"
              role="listbox"
              aria-label="Search results"
            >
              {results.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">No places found.</li>}
              {results.map((result) => (
                <li key={`${result.latitude},${result.longitude}`}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => {
                      moveTo({ latitude: result.latitude, longitude: result.longitude }, "search");
                      setResults(null);
                    }}
                    className="flex w-full items-start gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
                  >
                    <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="line-clamp-2">{result.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {(gps.status === "error" || searchError) && (
        <p className="flex items-start gap-2 text-sm text-amber-700 dark:text-amber-400" role="status">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {gps.status === "error" ? gps.message : searchError}
        </p>
      )}

      <div
        className={cn(
          // `isolate` keeps Leaflet's high z-indexes inside the map (so it never covers the sticky header).
          "relative isolate h-72 overflow-hidden rounded-xl border sm:h-96",
          invalid && "border-destructive ring-3 ring-destructive/20",
        )}
      >
        <LeafletPinMap value={value} flyToKey={flyToKey} onPick={(position) => onChange(position, "map")} />
        {!value && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-[500] flex justify-center px-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-background/95 px-3 py-1.5 text-xs font-medium shadow">
              <Crosshair className="size-3.5" aria-hidden /> Tap the map where the problem is
            </span>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {value ? (
          <>
            Pin at {value.latitude.toFixed(5)}, {value.longitude.toFixed(5)}
            {gps.status === "located" && ` · GPS accuracy about ${gps.accuracy} m`} · drag the pin or tap the map to adjust.
          </>
        ) : (
          "Your exact location is shown publicly on the report so others can find the issue."
        )}
      </p>
    </div>
  );
}
