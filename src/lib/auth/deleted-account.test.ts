import { describe, expect, it } from "vitest";
import { anonymousDetails, isDeletedAccount } from "./deleted-account";

describe("deleted accounts", () => {
  it("recognises a deleted account", () => {
    expect(isDeletedAccount(anonymousDetails().email)).toBe(true);
  });
  // Your test: a normal address is NOT a deleted account
  it("a normal address is NOT a deleted account", () => {
    expect(isDeletedAccount("hehe@gmail.com")).toBe(false);
  });
});