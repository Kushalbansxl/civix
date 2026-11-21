import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { latitudeSchema, longitudeSchema } from "@/lib/geo";
import { requireApiPermission } from "@/server/auth/session";
import { AppError, toErrorResponse, validationError } from "@/server/errors";
import { reverseGeocode } from "@/server/geocoding/nominatim";
import { enforceRateLimit } from "@/server/rate-limit";

const querySchema = z.object({ lat: latitudeSchema, lng: longitudeSchema });

/** GET /api/geocode/reverse?lat=..&lng=.. — address suggestions for a map pin. */
export async function GET(request: NextRequest) {
  try {
    const user = await requireApiPermission("issue:create");
    await enforceRateLimit("geocode", user.id);

    const query = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!query.success) throw validationError(query.error);

    // Round to ~1 m so nearby pins share a cache entry.
    const lat = Number(query.data.lat.toFixed(5));
    const lng = Number(query.data.lng.toFixed(5));

    const address = await reverseGeocode(lat, lng).catch((error: unknown) => {
      console.error("Reverse geocoding failed:", error);
      throw new AppError(502, "GEOCODER_UNAVAILABLE", "Couldn't look up this address. You can type it in instead.");
    });
    return NextResponse.json({ address });
  } catch (error) {
    return toErrorResponse(error);
  }
}
