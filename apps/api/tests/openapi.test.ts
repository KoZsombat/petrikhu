import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

describe("OpenAPI startup", () => {
  test("registers contracts schemas in a fresh production process", () => {
    const entry = resolve(import.meta.dir, "../src/openapi.ts");
    const result = spawnSync(
      process.execPath,
      [
        "-e",
        `import { openApiDocument } from ${JSON.stringify(entry)}; console.log(Object.keys(openApiDocument.paths).length);`,
      ],
      {
        env: {
          ...process.env,
          NODE_ENV: "production",
          BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
          ADMIN_PASSWORD: "ci-password-123",
        },
        encoding: "utf8",
      },
    );
    expect(result.stderr).not.toContain("TypeError");
    expect(result.status).toBe(0);
    expect(Number(result.stdout.trim())).toBeGreaterThan(0);
  });
});
