"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, PIN_ZOOM, type LatLng } from "@/lib/geo";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "@/lib/map-config";
import { pinIcon } from "./pin-icon";

/**
 * The Leaflet part of the location picker. Leaflet needs `window`, so this
 * file is only ever loaded in the browser (see location-picker.tsx).
 *
 * Plain Leaflet (not react-leaflet), for the same reason as
 * leaflet-static-map.tsx: Next.js hides and re-shows pages with React
 * <Activity>, re-running effects on the same DOM. Each effect run here
 * creates a fresh map and each cleanup removes it, so that's safe.
 */
export type LeafletPinMapProps = {
  value: LatLng | null;
  /** Bumped when the map should fly to `value` (GPS fix or search result). */
  flyToKey: number;
  onPick: (position: LatLng) => void;
};

export default function LeafletPinMap({ value, flyToKey, onPick }: LeafletPinMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  // Leaflet's event handlers are registered once, so they read the LATEST
  // value and callback through refs instead of capturing stale ones.
  const onPickRef = useRef(onPick);
  const valueRef = useRef(value);
  useEffect(() => {
    onPickRef.current = onPick;
    valueRef.current = value;
  });

  // 1. Create the map (and remove it on cleanup).
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const start = valueRef.current;
    const map = L.map(container, {
      center: start ? [start.latitude, start.longitude] : [DEFAULT_MAP_CENTER.latitude, DEFAULT_MAP_CENTER.longitude],
      zoom: start ? PIN_ZOOM : DEFAULT_MAP_ZOOM,
      scrollWheelZoom: true,
    });
    L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 19 }).addTo(map);
    map.on("click", (event: L.LeafletMouseEvent) =>
      onPickRef.current({ latitude: event.latlng.lat, longitude: event.latlng.lng }),
    );
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // 2. Keep the pin in sync with `value` (runs after the map exists).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    const position: L.LatLngTuple = [value.latitude, value.longitude];
    if (markerRef.current) {
      markerRef.current.setLatLng(position);
      return;
    }
    const marker = L.marker(position, { icon: pinIcon, draggable: true, keyboard: false }).addTo(map);
    marker.on("dragend", () => {
      const { lat, lng } = marker.getLatLng();
      onPickRef.current({ latitude: lat, longitude: lng });
    });
    markerRef.current = marker;
  }, [value]);

  // 3. Fly to `value` only on explicit requests (GPS fix, search result),
  //    not on every click or drag of the pin.
  useEffect(() => {
    const map = mapRef.current;
    const target = valueRef.current;
    if (map && target && flyToKey > 0) {
      map.flyTo([target.latitude, target.longitude], Math.max(map.getZoom(), PIN_ZOOM), { duration: 0.8 });
    }
  }, [flyToKey]);

  return <div ref={containerRef} className="size-full" />;
}
