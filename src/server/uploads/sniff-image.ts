import type { AllowedImageType } from "@/lib/uploads";

/**
 * Detects the real image type from the file's first bytes ("magic numbers").
 * The browser-supplied MIME type and file name are just claims; these bytes
 * are what the file actually is.
 */
export function sniffImageType(bytes: Uint8Array): AllowedImageType | null {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, i) => bytes[offset + i] === byte);

  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // "RIFF" .... "WEBP"
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}
