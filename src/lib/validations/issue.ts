import { z } from "zod";
import { latitudeSchema, longitudeSchema } from "@/lib/geo";
import { MAX_IMAGES_PER_ISSUE, MIN_IMAGES_PER_ISSUE } from "@/lib/uploads";

/** Optional text field: trimmed, and "" becomes undefined. */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional()
    .transform((value) => (value ? value : undefined));

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 2000;

/**
 * The report form, validated in the browser for instant feedback and again
 * on the server (the authoritative check) — same schema in both places.
 */
export const createIssueSchema = z.object({
  title: z
    .string()
    .trim()
    .min(8, "Add a short title, at least 8 characters")
    .max(TITLE_MAX, `Title must be at most ${TITLE_MAX} characters`)
    .regex(/\p{L}/u, "Use words to describe the problem"),
  description: z
    .string()
    .trim()
    .min(20, "Describe the problem in at least 20 characters")
    .max(
      DESCRIPTION_MAX,
      `Description must be at most ${DESCRIPTION_MAX} characters`,
    ),
  categoryId: z.string().min(1, "Choose a category"),
  remarks: optionalText(1000, "Remarks"),

  latitude: latitudeSchema,
  longitude: longitudeSchema,
  address: optionalText(300, "Address"),
  landmark: optionalText(200, "Landmark"),
  locality: optionalText(120, "Locality"),
  city: z
    .string()
    .trim()
    .min(2, "Enter the city or town")
    .max(120, "City must be at most 120 characters"),

  imageTokens: z
    .array(z.string().min(1))
    .min(MIN_IMAGES_PER_ISSUE, "Add at least one photo of the problem")
    .max(
      MAX_IMAGES_PER_ISSUE,
      `You can add up to ${MAX_IMAGES_PER_ISSUE} photos`,
    ),
});

export type CreateIssueInput = z.input<typeof createIssueSchema>;
export type CreateIssueData = z.output<typeof createIssueSchema>;
