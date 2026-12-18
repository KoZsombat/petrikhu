import { describe, expect, test } from "bun:test";
import { resolveAppEnv } from "../../../scripts/compose";

describe("compose mode", () => {
  test("defaults to dev when APP_ENV and .env are absent", () => {
    expect(resolveAppEnv(undefined, "")).toBe("dev");
  });

  test("environment overrides .env", () => {
    expect(resolveAppEnv("prod", "APP_ENV=dev\n")).toBe("prod");
  });

  test("reads APP_ENV from .env including quotes and comments", () => {
    expect(resolveAppEnv(undefined, "# local\nAPP_ENV='prod' # production\n")).toBe("prod");
  });

  test("rejects unknown modes", () => {
    expect(() => resolveAppEnv("staging", "")).toThrow('APP_ENV must be "dev" or "prod"');
  });
});
