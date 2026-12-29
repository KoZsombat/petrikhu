import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

describe("OpenAPI startup", () => {
  test("registers contracts schemas and the petrik cookie scheme in a fresh production process", () => {
    const entry = resolve(import.meta.dir, "../src/openapi.ts");
    const result = spawnSync(
      process.execPath,
      [
        "-e",
        `import { openApiDocument } from ${JSON.stringify(entry)}; const scheme = openApiDocument.components?.securitySchemes?.cookieAuth; console.log(JSON.stringify({ paths: Object.keys(openApiDocument.paths).length, cookieName: scheme?.name ?? null }));`,
      ],
      {
        env: {
          ...process.env,
          NODE_ENV: "production",
          BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
          ADMIN_PASSWORD: "ci-password-123",
          ADMIN_ORIGIN: "https://admin.ci.example.com",
          BETTER_AUTH_URL: "https://admin.ci.example.com",
          PUBLIC_SITE_URL: "https://ci.example.com",
        },
        encoding: "utf8",
      },
    );
    expect(result.stderr).not.toContain("TypeError");
    expect(result.status).toBe(0);
    const parsed = JSON.parse(result.stdout.trim()) as {
      paths: number;
      cookieName: string | null;
    };
    expect(parsed.paths).toBeGreaterThan(0);
    expect(parsed.cookieName).toBe("petrik.session_token");
  });
});
