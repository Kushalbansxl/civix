"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, PIN_ZOOM, type LatLng } from "@/lib/geo";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "@/lib/map-config";
import { pinIcon } from "./pin-icon";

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
