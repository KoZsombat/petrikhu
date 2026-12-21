import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "../../..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");

describe("shared theme", () => {
  test("defines admin aliases and public petrik tokens with preserved values", () => {
    const theme = read("packages/ui/src/theme.css");
    for (const token of [
      "--color-ink: #16211d",
      "--color-soft: #48524b",
      "--color-faint: #5f675f",
      "--color-cream: #f2f4f3",
      "--color-surface: #ffffff",
      "--color-tint: #e2f1ed",
      "--color-accent: #2b8272",
      "--color-accent-dark: #1d5d51",
      "--color-line: rgba(22, 33, 29, 0.18)",
      "--color-line-soft: rgba(22, 33, 29, 0.10)",
      "--color-danger: #b42318",
      "--color-warning: #8a5a00",
      "--color-petrikbg: #f2f4f3",
      "--color-petrikcard: #ffffff",
      "--color-petrikink: #16211d",
      "--color-petriksoft: #4f5957",
      "--color-petrikfaint: #66706e",
      "--color-petrikcream: #ffffff",
      "--color-petrikaccent: #2b8272",
      "--color-petrikaccentdark: #1d5d51",
      "--color-petriktint: #e2f1ed",
      "--color-petrikpale: #85c1b6",
      "--color-petriklight: #b1d258",
      "--color-petrikline: #e3e6e5",
      "--color-petriklinesoft: #eceeee",
      "--color-petriklink: rgba(255, 255, 255, 0.78)",
      '--font-display: "Archivo", system-ui, -apple-system, "Segoe UI", sans-serif',
      '--font-body: "Archivo", system-ui, -apple-system, "Segoe UI", sans-serif',
    ]) {
      expect(theme).toContain(token);
    }
    expect(theme).toContain('font-family: "Archivo"');
    expect(theme).toContain('font-family: "Newsreader"');
  });

  test("both apps import the shared theme and scan package sources", () => {
    const admin = read("apps/admin/src/styles.css");
    const web = read("apps/web/src/styles/globals.css");
    for (const css of [admin, web]) {
      expect(css).toContain('@import "@petrikhu/ui/theme.css";');
      expect(css).toContain("@source");
    }
    expect(admin).toContain('@source "../../../packages/ui/src";');
    expect(web).toContain('@source "../../../../packages/ui/src";');
  });

  test("web compatibility theme re-exports the shared theme", () => {
    expect(read("apps/web/src/styles/theme.css")).toContain('@import "@petrikhu/ui/theme.css";');
  });
});
