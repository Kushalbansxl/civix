import { z } from "zod";

export type LatLng = { latitude: number; longitude: number };

/** Structured address returned by reverse geocoding (all fields optional). */
export type AddressDetails = {
  address: string | null;
  locality: string | null;
  city: string | null;
  state: string | null;
  postcode: string | null;
};

export type PlaceSearchResult = LatLng & { label: string };

export const latitudeSchema = z.coerce.number().min(-90).max(90);
export const longitudeSchema = z.coerce.number().min(-180).max(180);

/** Default map view before the user shares a location (centre of India). */
export const DEFAULT_MAP_CENTER: LatLng = { latitude: 21.1458, longitude: 79.0882 };
export const DEFAULT_MAP_ZOOM = 5;
export const PIN_ZOOM = 17;
