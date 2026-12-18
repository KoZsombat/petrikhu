import { describe, expect, test } from "bun:test";
import { errorMessage } from "../src/lib/api";

describe("errorMessage", () => {
  test("returns the message of Error instances", () => {
    expect(errorMessage(new Error("boom"), "fallback")).toBe("boom");
  });

  test("returns the fallback for non-Error causes", () => {
    expect(errorMessage("boom", "fallback")).toBe("fallback");
    expect(errorMessage({ message: "boom" }, "fallback")).toBe("fallback");
    expect(errorMessage(null, "fallback")).toBe("fallback");
  });
});
