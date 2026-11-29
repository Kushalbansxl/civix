"use client";

import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import type { LatLng } from "@/lib/geo";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "@/lib/map-config";
import { pinIcon } from "./pin-icon";

/**
 * A read-only map with one pin. Browser-only (see issue-location-map.tsx).
 * Scroll-wheel zoom is off so scrolling the page never gets "stuck" in the map.
 */
export default function LeafletStaticMap({ position }: { position: LatLng }) {
  const center: [number, number] = [position.latitude, position.longitude];
  return (
    <MapContainer center={center} zoom={16} scrollWheelZoom={false} className="size-full">
      <TileLayer url={MAP_TILE_URL} attribution={MAP_ATTRIBUTION} maxZoom={19} />
      <Marker position={center} icon={pinIcon} keyboard={false} />
    </MapContainer>
  );
}
