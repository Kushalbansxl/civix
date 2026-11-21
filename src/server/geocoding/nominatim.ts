import "server-only";
import { cacheLife } from "next/cache";
import type { AddressDetails, PlaceSearchResult } from "@/lib/geo";
import { env } from "@/server/env";

/**
 * OpenStreetMap Nominatim. Free, but its usage policy requires an
 * identifying User-Agent, at most ~1 request/second, and caching results.
 * We call it only from the server (never the browser), cache every result,
 * and rate-limit users. For high traffic, swap in a paid geocoder here.
 */
const BASE_URL = "https://nominatim.openstreetmap.org";

type NominatimAddress = Partial<
  Record<
    | "road" | "neighbourhood" | "suburb" | "quarter" | "city_district" | "city" | "town" | "village"
    | "municipality" | "county" | "state_district" | "state" | "postcode" | "house_number" | "amenity",
    string
  >
>;

async function nominatim<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(path, BASE_URL);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set("format", "jsonv2");

  const response = await fetch(url, {
    headers: { "User-Agent": env.GEOCODER_USER_AGENT, "Accept-Language": "en" },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Nominatim responded ${response.status}`);
  return response.json() as Promise<T>;
}

const first = (...values: (string | undefined)[]) => values.find((value) => value && value.trim()) ?? null;

export async function reverseGeocode(latitude: number, longitude: number): Promise<AddressDetails | null> {
  "use cache";
  cacheLife("weeks"); // addresses rarely change; also keeps us polite to Nominatim

  const result = await nominatim<{ display_name?: string; address?: NominatimAddress; error?: string }>("/reverse", {
    lat: latitude.toFixed(6),
    lon: longitude.toFixed(6),
    zoom: "18",
    addressdetails: "1",
  });
  if (!result.address) return null;

  const a = result.address;
  const street = [a.house_number, a.road].filter(Boolean).join(" ");
  const locality = first(a.suburb, a.neighbourhood, a.quarter, a.city_district);
  const city = first(a.city, a.town, a.municipality, a.village, a.state_district, a.county);
  // Only a street-level line belongs in `address`; locality and city have their own fields.
  const address = first(street, a.amenity);
  return {
    address: address && address !== locality && address !== city ? address : null,
    locality,
    city,
    state: first(a.state),
    postcode: first(a.postcode),
  };
}

export async function searchPlaces(query: string): Promise<PlaceSearchResult[]> {
  "use cache";
  cacheLife("days");

  const results = await nominatim<{ display_name: string; lat: string; lon: string }[]>("/search", {
    q: query,
    limit: "5",
  });
  return results.map((r) => ({ label: r.display_name, latitude: Number(r.lat), longitude: Number(r.lon) }));
}
