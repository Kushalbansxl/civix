import { readFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/server/env";
import { LOCAL_UPLOAD_ROOT } from "@/server/storage/local";

const CONTENT_TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

/**
 * GET /api/uploads/<folder>/<file> — serves images stored by the LOCAL
 * development driver. Disabled (404) when Cloudinary is in use.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/uploads/[...path]">) {
  if (env.STORAGE_DRIVER !== "local") return new Response("Not found", { status: 404 });

  const segments = (await params).path;
  const filePath = path.resolve(LOCAL_UPLOAD_ROOT, ...segments);
  const contentType = CONTENT_TYPES[path.extname(filePath).toLowerCase()];

  // Block path traversal (../) and anything that isn't a stored image.
  if (!filePath.startsWith(LOCAL_UPLOAD_ROOT + path.sep) || !contentType) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const data = await readFile(filePath);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
