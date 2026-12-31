import { describe, expect, test } from "vitest";
import { mapBoundsSchema } from "./map";

// The numbers arrive as text, because they come from the address bar.
const pune = { north: "18.7", south: "18.4", east: "74.0", west: "73.7" };

describe("mapBoundsSchema", () => {
  test("accepts a normal area and turns the text into numbers", () => {
    expect(mapBoundsSchema.parse(pune)).toEqual({ north: 18.7, south: 18.4, east: 74, west: 73.7 });
  });

  test("refuses south above north", () => {
    expect(mapBoundsSchema.safeParse({ ...pune, south: "20" }).success).toBe(false);
  });

  test("refuses a place that isn't on Earth", () => {
    expect(mapBoundsSchema.safeParse({ ...pune, north: "999" }).success).toBe(false);
  });

  test("refuses a missing side", () => {
    expect(mapBoundsSchema.safeParse({ ...pune, east: undefined }).success).toBe(false);
  });
});
