"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from "@/lib/geo";
import { PRIORITY_META, UNASSESSED_PRIORITY } from "@/lib/issues/display";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "@/lib/map-config";
import type { MapBounds } from "@/lib/validations/map";
import type { MapPin } from "@/server/services/issues";
import { priorityPinIcon } from "./priority-pin-icon";

type LeafletIssuesMapProps = {
  pins: MapPin[];
  /** Called once the map is ready, and each time the user stops moving it. */
  onBoundsChange: (bounds: MapBounds) => void;
  onSelect: (pin: MapPin | null) => void;
};

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/** Plain Leaflet, for the reason explained in leaflet-static-map.tsx. */
export default function LeafletIssuesMap({ pins, onBoundsChange, onSelect }: LeafletIssuesMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  // Remembered so the map returns to the same place after Next.js hides and re-shows the page.
  const viewRef = useRef<{ center: L.LatLngExpression; zoom: number }>({
    center: [DEFAULT_MAP_CENTER.latitude, DEFAULT_MAP_CENTER.longitude],
    zoom: DEFAULT_MAP_ZOOM,
  });
  // Leaflet's handlers are registered once, so they read the latest callbacks here.
  const callbacksRef = useRef({ onBoundsChange, onSelect });
  useEffect(() => {
    callbacksRef.current = { onBoundsChange, onSelect };
  });

  // 1. The map itself.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, { ...viewRef.current, minZoom: 3 });
    L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 19 }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);

    const report = () => {
      viewRef.current = { center: map.getCenter(), zoom: map.getZoom() };
      const bounds = map.getBounds();
      callbacksRef.current.onBoundsChange({
        north: clamp(bounds.getNorth(), 90),
        south: clamp(bounds.getSouth(), 90),
        east: clamp(bounds.getEast(), 180),
        west: clamp(bounds.getWest(), 180),
      });
    };
    map.on("moveend", report); // fires when a drag or zoom ENDS, not during it
    map.on("click", () => callbacksRef.current.onSelect(null));
    report();

    return () => {
      map.remove();
      layerRef.current = null;
    };
  }, []);

  // 2. The pins (after the map exists).
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    layer.clearLayers();
    // Least urgent first, so red pins end up on top where they overlap.
    for (const pin of [...pins].reverse()) {
      const marker = L.marker([pin.latitude, pin.longitude], {
        icon: priorityPinIcon(pin.priority),
        zIndexOffset: pin.priority === "RED" ? 1000 : pin.priority === "YELLOW" ? 500 : 0,
      }).addTo(layer);
      const select = () => callbacksRef.current.onSelect(pin);
      marker.on("click", select);

      // Keyboard and screen readers: Leaflet makes pins focusable, we name them.
      const element = marker.getElement();
      const priority = pin.priority ? PRIORITY_META[pin.priority].label : UNASSESSED_PRIORITY.label;
      element?.setAttribute("role", "button");
      element?.setAttribute("aria-label", `${pin.title}, ${priority}`);
      element?.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        select();
      });
    }
  }, [pins]);

  return <div ref={containerRef} className="size-full" />;
}
