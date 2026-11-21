import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageProvider, StoredImage, UploadImageInput } from "./types";

/** Files live outside /public and are served by GET /api/uploads/[...path]. */
export const LOCAL_UPLOAD_ROOT = path.join(process.cwd(), ".uploads");

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Development-only driver: no account needed, nothing leaves your machine. */
export const localStorageProvider: StorageProvider = {
  name: "local",

  async uploadImage({ data, contentType, folder }: UploadImageInput): Promise<StoredImage> {
    const format = EXTENSIONS[contentType];
    if (!format) throw new Error(`Unsupported content type: ${contentType}`);

    const publicId = `${folder}/${randomUUID()}.${format}`;
    const filePath = path.join(LOCAL_UPLOAD_ROOT, publicId);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, data);

    return { publicId, url: `/api/uploads/${publicId}`, width: null, height: null, bytes: data.length, format };
  },

  async deleteImage(publicId: string) {
    const filePath = path.resolve(LOCAL_UPLOAD_ROOT, publicId);
    if (!filePath.startsWith(LOCAL_UPLOAD_ROOT + path.sep)) return; // never escape the upload root
    await rm(filePath, { force: true });
  },
};
