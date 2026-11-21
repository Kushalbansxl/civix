import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireApiPermission } from "@/server/auth/session";
import { AppError, toErrorResponse, validationError } from "@/server/errors";
import { searchPlaces } from "@/server/geocoding/nominatim";
import { enforceRateLimit } from "@/server/rate-limit";

const querySchema = z.object({ q: z.string().trim().min(3).max(200) });

/** GET /api/geocode/search?q=.. — find a place to move the map to (when GPS is unavailable). */
export async function GET(request: NextRequest) {
  try {
    const user = await requireApiPermission("issue:create");
    await enforceRateLimit("geocode", user.id);

    const query = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!query.success) throw validationError(query.error);

    const results = await searchPlaces(query.data.q.toLowerCase()).catch((error: unknown) => {
      console.error("Place search failed:", error);
      throw new AppError(502, "GEOCODER_UNAVAILABLE", "Place search is unavailable right now. Move the map manually instead.");
    });
    return NextResponse.json({ results });
  } catch (error) {
    return toErrorResponse(error);
  }
}
