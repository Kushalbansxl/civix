import { describe, expect, test } from "vitest";
import { canTransition } from "./workflow";

describe("the status workflow", () => {
  test("a pending report can be verified", () => {
    expect(canTransition("PENDING_VERIFICATION", "VERIFIED")).toBe(true);
  });

  test("a rejected report can never be verified", () => {
    expect(canTransition("REJECTED", "VERIFIED")).toBe(false);
  });

  test("a verified report can never be rejected,", () => {
    expect(canTransition("VERIFIED", "REJECTED")).toBe(false);
  });

  test("a resolved report can be reopened", () => {
    expect(canTransition("RESOLVED", "REOPENED")).toBe(true);
  });

  test("an under process report can never be rejected", () => {
    expect(canTransition("UNDER_PROCESS", "REJECTED")).toBe(false);
  });

  test("A resolved report can never be pending verification", () => {
    expect(canTransition("RESOLVED", "PENDING_VERIFICATION")).toBe(false);
  });

  test("a verified report can never go back to pending", () => {
    expect(canTransition("VERIFIED", "PENDING_VERIFICATION")).toBe(false);
  });

  test("a pending report can never be resolved directly", () => {
    expect(canTransition("PENDING_VERIFICATION", "RESOLVED")).toBe(false);
  });

  test("a verified report can never be resolved directly", () => {
    expect(canTransition("VERIFIED", "RESOLVED")).toBe(false);
  });

  test("Work can't go backwards", () => {
    expect(canTransition("WORK_IN_PROGRESS", "UNDER_PROCESS")).toBe(false);
  });

  test("A reopened report is not a dead end", () => {
    expect(canTransition("REOPENED", "UNDER_PROCESS")).toBe(true);
  });
});
