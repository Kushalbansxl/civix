import { z } from "zod";
import { latitudeSchema, longitudeSchema } from "@/lib/geo";

/** The most pins one request returns, however large the area. */
export const MAP_PIN_LIMIT = 500;

export const mapBoundsSchema = z
  .object({
    north: latitudeSchema,
    south: latitudeSchema,
    east: longitudeSchema,
    west: longitudeSchema,
  })
  .refine((data) => data.south < data.north, {
    message: "South can't be above north",
    path: ["south"],
  });

export type MapBounds = z.infer<typeof mapBoundsSchema>;
