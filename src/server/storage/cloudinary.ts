import "server-only";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { env } from "@/server/env";
import type { StorageProvider, StoredImage, UploadImageInput } from "./types";

let configured = false;
function client() {
  if (!configured) {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

export const cloudinaryStorageProvider: StorageProvider = {
  name: "cloudinary",

  async uploadImage({ data, folder }: UploadImageInput): Promise<StoredImage> {
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = client().uploader.upload_stream(
        {
          folder: `roadeport/${folder}`,
          resource_type: "image",
          allowed_formats: ["jpg", "png", "webp"], // Cloudinary re-checks the format too
          // Incoming transformation: store a size-bounded copy. (EXIF such as GPS is
          // already stripped by the browser re-encoding the photo before upload.)
          transformation: [{ width: 2560, height: 2560, crop: "limit" }],
          unique_filename: true,
          overwrite: false,
        },
        (error, response) => (error || !response ? reject(error ?? new Error("Empty upload response")) : resolve(response)),
      );
      stream.end(data);
    });

    return {
      publicId: result.public_id,
      url: result.secure_url,
      width: result.width ?? null,
      height: result.height ?? null,
      bytes: result.bytes,
      format: result.format,
    };
  },

  async deleteImage(publicId: string) {
    await client().uploader.destroy(publicId, { resource_type: "image", invalidate: true });
  },
};
