import { NextResponse, type NextRequest } from "next/server";
import { mapBoundsSchema } from "@/lib/validations/map";
import { toErrorResponse, validationError } from "@/server/errors";
import { listMapIssues } from "@/server/services/issues";

/**
 * GET /api/issues/map?north=&south=&east=&west= — pins for the visible area.
 * Public, like Explore: it only ever returns what everyone may see.
 */
export async function GET(request: NextRequest) {
  try {
    const bounds = mapBoundsSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!bounds.success) throw validationError(bounds.error);

    return NextResponse.json(await listMapIssues(bounds.data));
  } catch (error) {
    return toErrorResponse(error);
  }
}
