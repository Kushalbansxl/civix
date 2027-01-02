import { describe, expect, test } from "vitest";
import {
  DEMO_ACCOUNTS,
  demoPageUrl,
  isDemoAccount,
  mayResetDemo,
  maySeedDemoData,
} from "./demo";

const LOCAL = "postgresql://me@localhost:5432/roadeport_dev?schema=public";
const LIVE =
  "postgresql://user:secret@ep-example.neon.tech/civix?sslmode=require";

describe("maySeedDemoData", () => {
  test("allows the database on this computer", () => {
    expect(maySeedDemoData({ DATABASE_URL: LOCAL })).toBe(true);
  });

  test("never puts demo accounts on a live database by accident", () => {
    expect(maySeedDemoData({ DATABASE_URL: LIVE })).toBe(false);
    expect(maySeedDemoData({ DATABASE_URL: LIVE, DEMO_MODE: "false" })).toBe(
      false,
    );
  });

  test("allows a live database when DEMO_MODE is on", () => {
    expect(maySeedDemoData({ DATABASE_URL: LIVE, DEMO_MODE: "true" })).toBe(
      true,
    );
  });

  test("isn't fooled by 'localhost' elsewhere in the address", () => {
    expect(
      maySeedDemoData({
        DATABASE_URL: "postgresql://localhost:x@evil.example/localhost",
      }),
    ).toBe(false);
  });

  test("says no when the address is missing or unreadable", () => {
    expect(maySeedDemoData({})).toBe(false);
    expect(maySeedDemoData({ DATABASE_URL: "nonsense" })).toBe(false);
  });
});

describe("isDemoAccount", () => {
  test("the shared admin is a demo account", () => {
    expect(isDemoAccount(DEMO_ACCOUNTS.ADMIN)).toBe(true);
  });

  test("it still counts when written in CAPITALS", () => {
    expect(isDemoAccount(DEMO_ACCOUNTS.ADMIN.toUpperCase())).toBe(true);
  });

  test("a visitor's own account is NOT one", () => {
    expect(isDemoAccount("hehe@example.com")).toBe(false);
  });
});

describe("mayResetDemo", () => {
  test("A: resets the demo site", () => {
    expect(mayResetDemo({ demoMode: true, hasDemoAdmin: true })).toBe(true);
  });

  test("B: stops on a real site that got the demo's settings by mistake", () => {
    expect(mayResetDemo({ demoMode: true, hasDemoAdmin: false })).toBe(false);
  });

  test("C: stops when demo mode is off, even if the demo admin exists", () => {
    expect(mayResetDemo({ demoMode: false, hasDemoAdmin: true })).toBe(false);
  });

  test("D: stops on a normal real site", () => {
    expect(mayResetDemo({ demoMode: false, hasDemoAdmin: false })).toBe(false);
  });
});

describe("demoPageUrl", () => {
  test("the demo site uses its own page", () => {
    expect(demoPageUrl({ demoMode: true })).toBe("/demo");
  });
  test("the real site opens the demo's address", () => {
  expect(
    demoPageUrl({
      demoMode: false,
      demoUrl: "https://civix-demo.vercel.app",
    }),
 ).toBe("https://civix-demo.vercel.app/demo");
});
  // 2. real site without a demoUrl: what comes back?

  test("the real site without a demoUrl gives null", () => {
    expect(
      demoPageUrl({
        demoMode: false,
      }),
    ).toBe(null);
  });
});
