import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { backupPath } from "../../../scripts/backup";
import { composeFileFor, prodVolumeRemovalError, resolveAppEnv } from "../../../scripts/compose";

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

  test("rejects down -v/--volumes in prod but allows dev and plain down", () => {
    expect(prodVolumeRemovalError("prod", ["down", "-v"])).toContain("Refusing to remove volumes");
    expect(prodVolumeRemovalError("prod", ["down", "--volumes"])).toContain(
      "Refusing to remove volumes",
    );
    expect(prodVolumeRemovalError("prod", ["down", "-vf"])).toContain("Refusing to remove volumes");
    expect(prodVolumeRemovalError("prod", ["down"])).toBeUndefined();
    expect(prodVolumeRemovalError("prod", ["up", "-d"])).toBeUndefined();
    expect(prodVolumeRemovalError("dev", ["down", "-v"])).toBeUndefined();
  });

  test("backup path uses timestamped dump under gitignored backups dir", () => {
    expect(backupPath(new Date("2026-12-29T02:15:00.000Z"))).toBe(
      "backups/petrik-2026-12-29T02-15-00-000Z.dump",
    );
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
