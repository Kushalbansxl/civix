"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, PIN_ZOOM, type LatLng } from "@/lib/geo";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "@/lib/map-config";

/**
 * The Leaflet part of the location picker. Leaflet needs `window`, so this
 * file is only ever loaded in the browser (see location-picker.tsx).
 */
export type LeafletPinMapProps = {
  value: LatLng | null;
  /** Bumped when the map should fly to `value` (GPS fix or search result). */
  flyToKey: number;
  onPick: (position: LatLng) => void;
};

// Custom HTML pin: avoids Leaflet's default marker images, which break under bundlers.
const pinIcon = L.divIcon({
  className: "",
  iconSize: [32, 42],
  iconAnchor: [16, 40],
  html: `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 3px 4px rgb(0 0 0 / .3))">
    <path d="M16 1C8.3 1 2 7.2 2 14.9 2 25.3 16 41 16 41s14-15.7 14-26.1C30 7.2 23.7 1 16 1Z" fill="oklch(0.32 0.09 262)" stroke="white" stroke-width="2"/>
    <circle cx="16" cy="15" r="5.5" fill="white"/></svg>`,
});

function ClickToPlace({ onPick }: { onPick: LeafletPinMapProps["onPick"] }) {
  useMapEvents({
    click: (event) => onPick({ latitude: event.latlng.lat, longitude: event.latlng.lng }),
  });
  return null;
}

function FlyTo({ value, flyToKey }: { value: LatLng | null; flyToKey: number }) {
  const map = useMap();
  useEffect(() => {
    if (value && flyToKey > 0) {
      map.flyTo([value.latitude, value.longitude], Math.max(map.getZoom(), PIN_ZOOM), { duration: 0.8 });
    }
    // Only react to explicit fly requests, not to every drag of the pin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyToKey, map]);
  return null;
}

export default function LeafletPinMap({ value, flyToKey, onPick }: LeafletPinMapProps) {
  const initialCenter = useMemo(
    () => (value ? [value.latitude, value.longitude] : [DEFAULT_MAP_CENTER.latitude, DEFAULT_MAP_CENTER.longitude]) as [number, number],
    // The initial centre only; later moves go through FlyTo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <MapContainer
      center={initialCenter}
      zoom={value ? PIN_ZOOM : DEFAULT_MAP_ZOOM}
      scrollWheelZoom
      className="size-full"
    >
      <TileLayer url={MAP_TILE_URL} attribution={MAP_ATTRIBUTION} maxZoom={19} />
      <ClickToPlace onPick={onPick} />
      <FlyTo value={value} flyToKey={flyToKey} />
      {value && (
        <Marker
          position={[value.latitude, value.longitude]}
          icon={pinIcon}
          draggable
          keyboard={false}
          eventHandlers={{
            dragend: (event) => {
              const { lat, lng } = (event.target as L.Marker).getLatLng();
              onPick({ latitude: lat, longitude: lng });
            },
          }}
        />
      )}
    </MapContainer>
  );
}
