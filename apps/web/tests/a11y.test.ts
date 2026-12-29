import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const webRoot = resolve(import.meta.dir, "..");
const repoRoot = resolve(webRoot, "../..");
const readWeb = (path: string) => readFileSync(resolve(webRoot, path), "utf8");

function collectComponents(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collectComponents(full, out);
    else if (/\.(astro|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const componentFiles = collectComponents(resolve(webRoot, "src/components"));

const channel = (value: number) => {
  const srgb = value / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
};

const luminance = (hex: string) => {
  const value = Number.parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

const contrast = (foreground: string, background: string) => {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

const token = (theme: string, name: string) =>
  new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(theme)?.[1] ?? "";

describe("accessibility contract", () => {
  test("petrikfaint meets AA contrast on tint, page and card surfaces", () => {
    const theme = readFileSync(resolve(repoRoot, "packages/ui/src/theme.css"), "utf8");
    const faint = token(theme, "--color-petrikfaint");
    expect(faint).toMatch(/^#[0-9a-f]{6}$/i);
    for (const surfaceToken of ["--color-petriktint", "--color-petrikbg", "--color-petrikcard"]) {
      const surface = token(theme, surfaceToken);
      expect(surface).toMatch(/^#[0-9a-f]{6}$/i);
      expect(contrast(faint, surface)).toBeGreaterThanOrEqual(4.5);
    }
    expect(readWeb("src/styles/theme.css")).toContain('@import "@petrikhu/ui/theme.css";');
  });

  test("definition lists keep dt before dd in every stat block", () => {
    for (const file of [
      "src/components/home/Hero.astro",
      "src/components/home/Introduction.astro",
      "src/components/ui/StatCards.astro",
      "src/components/ui/StatGrid.astro",
    ]) {
      const source = readWeb(file);
      const list = /<dl\b[\s\S]*?<\/dl>/.exec(source)?.[0] ?? "";
      expect(list.length).toBeGreaterThan(0);
      const dtIndex = list.search(/<dt\b/);
      const ddIndex = list.search(/<dd\b/);
      expect(dtIndex).toBeGreaterThanOrEqual(0);
      expect(ddIndex).toBeGreaterThan(dtIndex);
    }
  });

  test("hero and embedded video frames use the youtube-nocookie origin", () => {
    expect(readWeb("src/components/home/Introduction.astro")).toContain(
      "https://www.youtube-nocookie.com/embed/",
    );
    for (const file of componentFiles) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/<iframe\b[\s\S]*?>/g)) {
        if (!match[0].includes("youtube")) continue;
        expect(match[0]).toContain("youtube-nocookie.com/embed");
      }
    }
  });

  test("search form has a visible label and a submit button", () => {
    const source = readWeb("src/components/ui/SearchBox.astro");
    expect(source).toContain("<label for={id}");
    expect(source).toMatch(/<label[^>]*class="mb-2 block/);
    expect(source).toContain('type="submit"');
    const input = /<Input\b[\s\S]*?\/>/.exec(source)?.[0] ?? "";
    expect(input).toContain("id={id}");
    expect(input).not.toContain("aria-label");
  });

  test("news, card and teacher components provide an h2 before card titles", () => {
    for (const file of [
      "src/components/ui/NewsRow.astro",
      "src/components/ui/NewsCard.astro",
      "src/components/ui/NewsRows.astro",
      "src/components/ui/CardGrid.astro",
      "src/components/teachers/TeacherCard.astro",
      "src/components/teachers/TeacherGrid.astro",
    ]) {
      expect(readWeb(file)).toContain("<h2");
    }
    for (const file of [
      "src/components/ui/NewsRows.astro",
      "src/components/ui/CardGrid.astro",
      "src/components/teachers/TeacherGrid.astro",
    ]) {
      expect(readWeb(file)).toContain("sr-only");
    }
  });

  test("repeated detail links include the article title in their accessible name", () => {
    expect(readWeb("src/components/ui/NewsCard.astro")).toContain(
      '{detailsLabel}<span class="sr-only">: {item.title}</span>',
    );
    expect(readWeb("src/components/ui/CardGrid.astro")).toContain(
      '<span class="sr-only">: {item.title}</span>',
    );
  });

  test("landmarks and menu labels stay unique and update on toggle", () => {
    const header = readWeb("src/components/layout/SiteHeader.astro");
    const upper = readWeb("src/components/layout/UpperHeader.astro");
    const footer = readWeb("src/components/layout/SiteFooter.astro");

    expect(header).toContain('aria-label={locale === "en" ? "Main menu" : "Főmenü"}');
    expect(upper).toMatch(/<nav\b[^>]*aria-label=/);
    expect(footer).toMatch(/<nav\b[^>]*aria-label=/);
    expect(upper).not.toContain('"Főmenü"');
    expect(footer).not.toContain('"Főmenü"');
    expect(footer).toContain('"Footer navigation"');
    expect(footer).toContain('"Legal links"');

    expect(header).toContain('data-label-open={t("nav.openMenu")}');
    expect(header).toContain("data-label-close=");
    expect(header).toContain('aria-expanded="false"');
    expect(header).toContain("button.dataset.labelClose");
  });

  test("language switch labels include visible text and active state", () => {
    const source = readWeb("src/components/layout/LanguageSwitch.astro");
    expect(source).toContain('role="group"');
    expect(source).toContain("Magyar (${entry.label})");
    expect(source).toContain("English (${entry.label})");
    expect(source).toContain('aria-current="true"');
  });

  test("links opening a new tab announce it to screen readers", () => {
    for (const file of componentFiles) {
      const source = readFileSync(file, "utf8");
      if (!source.includes('"_blank"') && !source.includes('startsWith("http")')) continue;
      expect(source).toMatch(/új lapon nyílik meg|opens in a new tab/);
    }
  });

  test("decorative icons are hidden from assistive technology", () => {
    const iconNames = [
      "Menu",
      "X",
      "ChevronDown",
      "ArrowRight",
      "Download",
      "FileText",
      "Lock",
      "Phone",
      "Mail",
      "MapPin",
      "Icon",
    ];
    for (const file of componentFiles) {
      const source = readFileSync(file, "utf8");
      for (const name of iconNames) {
        const tags = source.match(new RegExp(`<${name}\\b[^>]*>`, "g")) ?? [];
        for (const tag of tags) {
          expect(tag).toContain("aria-hidden");
        }
      }
    }
  });
});
