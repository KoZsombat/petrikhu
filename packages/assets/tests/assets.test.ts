import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import { listFiles, syncAssets } from "../src/sync";

const expected = [
  "apple-touch-icon.png",
  "favicon-32.png",
  "fonts/archivo-latin-ext-wght-normal.woff2",
  "fonts/archivo-latin-wght-normal.woff2",
  "fonts/newsreader-latin-ext-opsz-normal.woff2",
  "fonts/newsreader-latin-opsz-normal.woff2",
  "icon-192.png",
  "img/logo-208.png",
  "img/logo-416.png",
  "img/teacher-placeholder.png",
];

describe("shared assets", () => {
  test("package holds one copy of every shared asset", () => {
    expect(listFiles(join(import.meta.dir, "../public"))).toEqual(expected);
  });

  test("sync copies shared assets into both apps", () => {
    const root = mkdtempSync(join(tmpdir(), "petrik-assets-"));
    try {
      mkdirSync(join(root, "packages/assets"), { recursive: true });
      cpSync(
        join(import.meta.dir, "../public"),
        join(root, "packages/assets/public"),
        { recursive: true },
      );
      expect(syncAssets(root)).toBe(expected.length);
      for (const app of ["admin", "web"]) {
        const files = listFiles(join(root, "apps", app, "public"));
        expect(files).toEqual(expected);
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
