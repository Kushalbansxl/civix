import { describe, expect, test } from "vitest";
import { googleErrorMessage } from "./errors";

describe("googleErrorMessage", () => {
  test("no error gives no message", () => {
    expect(googleErrorMessage(null)).toBe(null);
  });

  test('"access_denied" (they pressed Cancel) gives no message', () => {
    expect(googleErrorMessage("access_denied")).toBe(null);
  });

  test("an unknown code gives the general message", () => {
    expect(googleErrorMessage("heyoo")).toBe(
      "Signing in with Google didn't work. Please try again.",
    );
  });
});
