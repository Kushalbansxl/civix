import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "@/server/env";
import type { StoredImage } from "@/server/storage";

/**
 * After an image passes validation and is stored, the client receives a
 * signed token describing it. A report can only reference images by token,
 * so nobody can attach an arbitrary URL or someone else's upload.
 *
 * Format: base64url(JSON payload) + "." + base64url(HMAC-SHA256).
 */
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

const payloadSchema = z.object({
  v: z.literal(1),
  userId: z.string(),
  publicId: z.string(),
  url: z.string(),
  width: z.number().nullable(),
  height: z.number().nullable(),
  bytes: z.number(),
  format: z.string(),
  exp: z.number(),
});

export type UploadTokenPayload = z.infer<typeof payloadSchema>;

// Derived key, so this signature can never be confused with an auth cookie signature.
const signingKey = createHmac("sha256", env.BETTER_AUTH_SECRET).update("roadeport:upload-token:v1").digest();

const sign = (data: string) => createHmac("sha256", signingKey).update(data).digest("base64url");

export function createUploadToken(userId: string, image: StoredImage): string {
  const payload: UploadTokenPayload = { v: 1, userId, ...image, exp: Date.now() + TOKEN_TTL_MS };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data)}`;
}

/** Returns the payload if the token is authentic, unexpired and owned by `userId`; otherwise null. */
export function verifyUploadToken(token: string, userId: string): UploadTokenPayload | null {
  const [data, signature] = token.split(".");
  if (!data || !signature) return null;

  const expected = Buffer.from(sign(data));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  try {
    const parsed = payloadSchema.safeParse(JSON.parse(Buffer.from(data, "base64url").toString("utf8")));
    if (!parsed.success) return null;
    if (parsed.data.userId !== userId || parsed.data.exp < Date.now()) return null;
    return parsed.data;
  } catch {
    return null;
  }
}
