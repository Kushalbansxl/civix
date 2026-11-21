import { MAX_UPLOAD_BYTES } from "@/lib/uploads";

/**
 * Re-encodes a photo in the browser before upload:
 *  - resizes phone photos (often 4000px+, 5–10 MB) to at most 2048px
 *  - applies the camera's EXIF rotation, then DROPS all EXIF metadata
 *    (GPS coordinates, device model, timestamps) — a privacy win
 *  - outputs JPEG, which every browser can encode
 *
 * The server still validates the result; this is about speed and privacy.
 */
const ATTEMPTS = [
  { maxDimension: 2048, quality: 0.82 },
  { maxDimension: 1600, quality: 0.75 },
  { maxDimension: 1280, quality: 0.7 },
];

export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    for (const { maxDimension, quality } of ATTEMPTS) {
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is not supported in this browser.");
      context.fillStyle = "#ffffff"; // transparent PNG areas become white, not black
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob;
    }
    throw new Error("This photo is too large even after compression.");
  } finally {
    bitmap.close();
  }
}
