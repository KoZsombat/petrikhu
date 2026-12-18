import { describe, expect, test } from "bun:test";
import { boolEnv, optionalTrimmed } from "../src/env-helpers";

describe("env helpers", () => {
  test("boolEnv defaults and parses booleans", () => {
    expect(boolEnv("false").parse(undefined)).toBe(false);
    expect(boolEnv("true").parse(undefined)).toBe(true);
    expect(boolEnv("false").parse("true")).toBe(true);
    expect(boolEnv("true").parse("false")).toBe(false);
  });

  test("optionalTrimmed trims and drops blank values", () => {
    expect(optionalTrimmed.parse(undefined)).toBeUndefined();
    expect(optionalTrimmed.parse("   ")).toBeUndefined();
    expect(optionalTrimmed.parse("  value  ")).toBe("value");
  });
});
