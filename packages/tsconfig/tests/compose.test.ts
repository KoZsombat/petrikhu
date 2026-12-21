import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { composeFileFor, resolveAppEnv } from "../../../scripts/compose";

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

  test("selects separate dev and prod compose files", () => {
    expect(composeFileFor("dev")).toBe("compose.dev.yaml");
    expect(composeFileFor("prod")).toBe("compose.yaml");
  });

  test("Launchpad prod file contains only prod services and no profiles", () => {
    const prod = readFileSync(resolve(import.meta.dir, "../../../compose.yaml"), "utf8");
    const dev = readFileSync(resolve(import.meta.dir, "../../../compose.dev.yaml"), "utf8");
    expect(prod).not.toContain("profiles:");
    expect(prod).toContain("  web:");
    expect(prod).toContain("  admin:");
    expect(prod).toContain("  tunnel:");
    expect(prod).not.toContain("pgdata-dev:");
    expect(dev).toContain("pgdata-dev:");
    expect(dev).not.toContain("  tunnel:");
  });
});
