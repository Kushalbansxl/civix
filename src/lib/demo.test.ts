import { describe, expect, test } from "vitest";
import { maySeedDemoData } from "./demo";

const LOCAL = "postgresql://me@localhost:5432/roadeport_dev?schema=public";
const LIVE = "postgresql://user:secret@ep-example.neon.tech/civix?sslmode=require";

describe("maySeedDemoData", () => {
  test("allows the database on this computer", () => {
    expect(maySeedDemoData({ DATABASE_URL: LOCAL })).toBe(true);
  });

  test("never puts demo accounts on a live database by accident", () => {
    expect(maySeedDemoData({ DATABASE_URL: LIVE })).toBe(false);
    expect(maySeedDemoData({ DATABASE_URL: LIVE, DEMO_MODE: "false" })).toBe(false);
  });

  test("allows a live database when DEMO_MODE is on", () => {
    expect(maySeedDemoData({ DATABASE_URL: LIVE, DEMO_MODE: "true" })).toBe(true);
  });

  test("isn't fooled by 'localhost' elsewhere in the address", () => {
    expect(maySeedDemoData({ DATABASE_URL: "postgresql://localhost:x@evil.example/localhost" })).toBe(false);
  });

  test("says no when the address is missing or unreadable", () => {
    expect(maySeedDemoData({})).toBe(false);
    expect(maySeedDemoData({ DATABASE_URL: "nonsense" })).toBe(false);
  });
});
