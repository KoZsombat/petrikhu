import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { boolEnv, optionalTrimmed } from "../src/env-helpers";

const envModule = resolve(import.meta.dir, "../src/env.ts");
const devEnv = {
  BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
};
const prodEnv = {
  NODE_ENV: "production",
  BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
  ADMIN_PASSWORD: "StrongPassword123!",
  PUBLIC_SITE_URL: "https://petrik.hu",
  ADMIN_ORIGIN: "https://admin.petrik.hu,https://admin2.petrik.hu",
  BETTER_AUTH_URL: "https://admin.petrik.hu",
};

function runEnv(env: Record<string, string>) {
  const result = spawnSync(process.execPath, ["run", envModule], {
    encoding: "utf8",
    env,
  });
  return {
    status: result.status,
    output: `${result.stdout}${result.stderr}`,
  };
}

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

describe("production env origin checks", () => {
  test("dev defaults still load", () => {
    expect(runEnv(devEnv).status).toBe(0);
  });

  test("production accepts https public origins with auth url in admin origins", () => {
    expect(runEnv(prodEnv).status).toBe(0);
  });

  test("production rejects http, localhost, loopback, ipv6 loopback and .local origins", () => {
    const cases = [
      { PUBLIC_SITE_URL: "http://petrik.hu" },
      { PUBLIC_SITE_URL: "https://localhost:4321" },
      { PUBLIC_SITE_URL: "https://127.0.0.1" },
      { ADMIN_ORIGIN: "https://[::1]" },
      { ADMIN_ORIGIN: "https://admin.local" },
      { BETTER_AUTH_URL: "http://admin.petrik.hu" },
    ];
    for (const override of cases) {
      const result = runEnv({ ...prodEnv, ...override });
      expect(result.status).toBe(1);
      expect(result.output).toContain("Refusing to start in production");
    }
  });

  test("production requires PUBLIC_SITE_URL and BETTER_AUTH_URL to be set explicitly", () => {
    const withoutPublic = Object.fromEntries(
      Object.entries(prodEnv).filter(([key]) => key !== "PUBLIC_SITE_URL"),
    );
    const missingPublic = runEnv(withoutPublic);
    expect(missingPublic.status).toBe(1);
    expect(missingPublic.output).toContain("PUBLIC_SITE_URL");

    const withoutAuth = Object.fromEntries(
      Object.entries(prodEnv).filter(([key]) => key !== "BETTER_AUTH_URL"),
    );
    const missingAuth = runEnv(withoutAuth);
    expect(missingAuth.status).toBe(1);
    expect(missingAuth.output).toContain("BETTER_AUTH_URL");
  });

  test("production requires BETTER_AUTH_URL to equal one ADMIN_ORIGIN entry", () => {
    const result = runEnv({
      ...prodEnv,
      BETTER_AUTH_URL: "https://other.petrik.hu",
    });
    expect(result.status).toBe(1);
    expect(result.output).toContain("BETTER_AUTH_URL must equal one ADMIN_ORIGIN entry");
  });
});
