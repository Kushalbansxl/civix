import { NextResponse } from "next/server";
import { requireApiPermission } from "@/server/auth/session";
import { toErrorResponse } from "@/server/errors";
import { countUnread } from "@/server/services/notifications";

/** GET /api/notifications/unread-count — the signed-in user's own count, for the header bell. */
export async function GET() {
  try {
    const user = await requireApiPermission("issue:engage");
    const count = await countUnread(user.id);
    return NextResponse.json({ count }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error);
  }
}
