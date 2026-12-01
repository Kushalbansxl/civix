"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import type { LatLng } from "@/lib/geo";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "@/lib/map-config";
import { pinIcon } from "./pin-icon";

/**
 * A read-only map with one pin. Browser-only (see issue-location-map.tsx).
 *
 * Uses plain Leaflet instead of react-leaflet on purpose. Next.js keeps
 * recently visited pages alive but hidden (React <Activity>): effects are
 * cleaned up when a page is hidden and run again when it's shown, on the
 * SAME DOM. react-leaflet kept a reference to its removed map and crashed
 * ("Map container is being reused"). Here every effect run creates a fresh
 * map and every cleanup removes it, so hide/show (and Strict Mode) are safe.
 *
 * Scroll-wheel zoom is off so scrolling the page never gets "stuck" in the map.
 */
export default function LeafletStaticMap({ position }: { position: LatLng }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { latitude, longitude } = position;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const center: L.LatLngTuple = [latitude, longitude];
    const map = L.map(container, { center, zoom: 16, scrollWheelZoom: false });
    L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 19 }).addTo(map);
    L.marker(center, { icon: pinIcon, keyboard: false }).addTo(map);

    return () => {
      map.remove();
    };
  }, [latitude, longitude]);

  return <div ref={containerRef} className="size-full" />;
}
