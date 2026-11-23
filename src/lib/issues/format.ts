/** Public, human-friendly issue reference, e.g. 42 → "CVX-00042". */
export function formatReference(referenceNumber: number): string {
  return `CVX-${String(referenceNumber).padStart(5, "0")}`;
}

/** Lower-cased, trimmed, single-spaced — how cities are compared for jurisdiction matching. */
export function normalizeCity(city: string): string {
  return city.trim().replace(/\s+/g, " ").toLowerCase();
}

/** All dates are shown in the platform's local time zone (configurable later per deployment). */
export const APP_TIME_ZONE = "Asia/Kolkata";

const dateFormatter = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: APP_TIME_ZONE });

export function formatDate(date: Date): string {
  return dateFormatter.format(date);
}

/** "Shivaji Road, Kasba Peth, Pune" from whichever parts exist. */
export function formatLocation(parts: { address?: string | null; locality?: string | null; city?: string | null }): string {
  // Address lines often already contain the locality/city; show each place name once.
  const seen = new Set<string>();
  const segments = [parts.address, parts.locality, parts.city]
    .flatMap((part) => (part ? part.split(",") : []))
    .map((segment) => segment.trim())
    .filter((segment) => {
      const key = segment.toLowerCase();
      if (!segment || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  return segments.join(", ") || "Location pinned on map";
}
