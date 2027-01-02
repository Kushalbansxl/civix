import "server-only";
import { z } from "zod";

/**
 * Server-side environment, validated once at startup.
 * Import `env` instead of reading `process.env` directly so a missing or
 * malformed variable fails loudly instead of causing a confusing runtime bug.
 */
const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
    BETTER_AUTH_URL: z.url(),

    // Image storage. "local" writes to ./.uploads — fine for development or a
    // single server with a persistent disk, NOT for serverless hosts like Vercel.
    STORAGE_DRIVER: z.enum(["local", "cloudinary"]).optional(),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),

    // The public demo site (see src/lib/demo.ts). Anything but "true" is off.
    DEMO_MODE: z
      .string()
      .optional()
      .transform((value) => value === "true"),

    // On the real site: the address of the separate demo site, for "Try the demo".
    DEMO_URL: z.url({ protocol: /^https?$/ }).optional(),

    // "Continue with Google". Without both, the button isn't shown.
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),

    // The Gmail account that sends email codes. The app password is shown by
    // Google in groups of four; the spaces don't belong to it.
    GMAIL_USER: z.string().optional(),
    GMAIL_APP_PASSWORD: z
      .string()
      .optional()
      .transform((value) => value?.replaceAll(" ", "")),

    // Proves that a request to /api/cron/* comes from the scheduler. Without
    // it, those routes refuse everyone.
    CRON_SECRET: z.string().min(32, "CRON_SECRET must be at least 32 characters").optional(),

    // Sent to OpenStreetMap Nominatim, whose usage policy requires an
    // identifying User-Agent. Put a contact URL or address in production.
    GEOCODER_USER_AGENT: z.string().default("Civix/0.1 (development)"),
  })
  .superRefine((value, ctx) => {
    // In production the driver must be chosen explicitly, so a deployment can
    // never silently write uploads to an ephemeral serverless disk.
    if (!value.STORAGE_DRIVER && value.NODE_ENV === "production") {
      ctx.addIssue({
        code: "custom",
        path: ["STORAGE_DRIVER"],
        message: 'Set STORAGE_DRIVER explicitly in production ("cloudinary" on Vercel).',
      });
    }
    if (Boolean(value.GMAIL_USER) !== Boolean(value.GMAIL_APP_PASSWORD)) {
      ctx.addIssue({
        code: "custom",
        path: ["GMAIL_USER"],
        message: "Set both GMAIL_USER and GMAIL_APP_PASSWORD, or neither.",
      });
    }
    // Without email, nobody has to confirm their address. Fine for the demo
    // and on your own computer, but a real site must not end up there silently.
    if (!value.GMAIL_USER && value.NODE_ENV === "production" && !value.DEMO_MODE) {
      ctx.addIssue({
        code: "custom",
        path: ["GMAIL_USER"],
        message: "A real site must confirm email addresses: set GMAIL_USER and GMAIL_APP_PASSWORD.",
      });
    }
    if (Boolean(value.GOOGLE_CLIENT_ID) !== Boolean(value.GOOGLE_CLIENT_SECRET)) {
      ctx.addIssue({
        code: "custom",
        path: ["GOOGLE_CLIENT_ID"],
        message: "Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither.",
      });
    }
    if (value.STORAGE_DRIVER === "cloudinary") {
      for (const key of ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"] as const) {
        if (!value[key]) ctx.addIssue({ code: "custom", path: [key], message: `${key} is required for Cloudinary` });
      }
    }
  });

const parsed = serverEnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Invalid environment variables. See .env.example.");
}

export const env = {
  ...parsed.data,
  STORAGE_DRIVER: parsed.data.STORAGE_DRIVER ?? "local",
  EMAIL_ENABLED: Boolean(parsed.data.GMAIL_USER),
  GOOGLE_ENABLED: Boolean(parsed.data.GOOGLE_CLIENT_ID),
};
