import { NextResponse } from "next/server";
import { z } from "zod";
import { ALLOWED_IMAGE_TYPES, formatBytes, MAX_UPLOAD_BYTES } from "@/lib/uploads";
import { requireApiPermission } from "@/server/auth/session";
import { badRequest, toErrorResponse } from "@/server/errors";
import { enforceRateLimit } from "@/server/rate-limit";
import { storage } from "@/server/storage";
import { sniffImageType } from "@/server/uploads/sniff-image";
import { createUploadToken, verifyUploadToken } from "@/server/uploads/upload-token";

/**
 * POST /api/uploads — upload ONE report photo (multipart field "file").
 *
 * Images are uploaded one per request as the user picks them, so each request
 * stays well under serverless body limits and every photo is validated here,
 * on the server, before it is stored.
 */
export async function POST(request: Request) {
  try {
    const user = await requireApiPermission("issue:create");
    await enforceRateLimit("imageUpload", user.id);

    // Reject oversized bodies before buffering them.
    const declaredLength = Number(request.headers.get("content-length") ?? 0);
    if (declaredLength > MAX_UPLOAD_BYTES + 64 * 1024) {
      throw badRequest(`Images must be ${formatBytes(MAX_UPLOAD_BYTES)} or smaller.`);
    }

    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw badRequest("Attach an image in the \"file\" field.");
    if (file.size === 0) throw badRequest("The image is empty.");
    if (file.size > MAX_UPLOAD_BYTES) throw badRequest(`Images must be ${formatBytes(MAX_UPLOAD_BYTES)} or smaller.`);

    const data = Buffer.from(await file.arrayBuffer());
    const detectedType = sniffImageType(data);
    if (!detectedType || !(ALLOWED_IMAGE_TYPES as readonly string[]).includes(detectedType)) {
      throw badRequest("Only JPG, PNG and WEBP images are allowed.");
    }

    const image = await storage.uploadImage({ data, contentType: detectedType, folder: "issues" });

    return NextResponse.json(
      {
        token: createUploadToken(user.id, image),
        url: image.url,
        width: image.width,
        height: image.height,
        bytes: image.bytes,
      },
      { status: 201 },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}

const deleteSchema = z.object({ token: z.string().min(1) });

/**
 * DELETE /api/uploads — discard a photo the user removed before submitting.
 * Only works for the uploader's own, not-yet-attached uploads (token check).
 */
export async function DELETE(request: Request) {
  try {
    const user = await requireApiPermission("issue:create");
    await enforceRateLimit("imageDelete", user.id);
    
    const body = deleteSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw badRequest("Missing upload token.");

    const upload = verifyUploadToken(body.data.token, user.id);
    if (!upload) throw badRequest("Invalid or expired upload token.");

    await storage.deleteImage(upload.publicId);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
