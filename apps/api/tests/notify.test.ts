import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

describe("admin notification links", () => {
  test("submission notifications point to the admin posts route", () => {
    const entry = resolve(import.meta.dir, "../src/lib/notify.ts");
    const result = spawnSync(
      process.execPath,
      [
        "-e",
        `import { adminPostsUrl } from ${JSON.stringify(entry)}; console.log(JSON.stringify([adminPostsUrl(["https://admin.petrik.hu"]), adminPostsUrl(["https://admin.petrik.hu/"]), adminPostsUrl([])]));`,
      ],
      {
        env: {
          ...process.env,
          BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
        },
        encoding: "utf8",
      },
    );

    expect(result.stderr).not.toContain("Invalid environment variables");
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout.trim())).toEqual([
      "https://admin.petrik.hu/posts",
      "https://admin.petrik.hu/posts",
      "/posts",
    ]);
  });
});
