/** Upload limits shared by the browser (early feedback) and the server (enforcement). */
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

/** Accept attribute for <input type="file">. */
export const IMAGE_ACCEPT = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

/** Max size of one upload request after in-browser compression (Vercel caps bodies at 4.5 MB). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Max size of the original photo the user picks (before compression). */
export const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

export const MIN_IMAGES_PER_ISSUE = 1;
export const MAX_IMAGES_PER_ISSUE = 5;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
