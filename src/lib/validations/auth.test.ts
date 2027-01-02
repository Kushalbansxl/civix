import { describe, expect, it } from "vitest";
import { codeSchema } from "./auth";

describe("codeSchema", () => {
  it("removes spaces", () => {
    expect(codeSchema.parse("123 456")).toBe("123456");
  });

  it("a code with only 5 digits is refused", () => {
    expect(() => codeSchema.parse("23421")).toThrow(
      "Enter the 6 digits from the email"
    );
  });

  it("a code with a letter in it is refused", () => {
    expect(() => codeSchema.parse("23a214")).toThrow(
      "Enter the 6 digits from the email"
    );
  });
});