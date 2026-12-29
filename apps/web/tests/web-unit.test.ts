import { describe, expect, test } from "bun:test";
import { budapestDateParts, dateTag } from "../src/lib/format";
import { MESSAGES, TRANSLATIONS, translator } from "../src/lib/i18n";
import {
  categoryHref,
  categoryPage,
  footerGroups,
  localizedHref,
  MAX_NEWS_PAGE,
  MENUS,
  parseNewsPage,
  upperLinks,
} from "../src/lib/site";
import { yearsSinceFounding } from "../src/lib/stats";

function section(locale: "hu" | "en", name: string): Record<string, string> {
  const root = MESSAGES[locale];
  if (typeof root !== "object" || root === null) throw new Error(`missing ${locale} messages`);
  const record = root as Record<string, unknown>;
  if (!(name in record)) throw new Error(`missing ${name}`);
  const value = record[name];
  if (typeof value !== "object" || value === null) throw new Error(`invalid ${name}`);
  const result = value as Record<string, unknown>;
  for (const [key, item] of Object.entries(result)) {
    if (typeof item !== "string") throw new Error(`invalid ${name}.${key}`);
  }
  return result as Record<string, string>;
}

describe("web i18n", () => {
  test("translator resolves live keys per locale", () => {
    expect(translator("hu")("site.name")).toBe("Petrik Lajos Két Tanítási Nyelvű Technikum");
    expect(translator("en")("site.name")).toBe("Petrik Lajos Bilingual Technical School");
    expect(translator("hu")("nav.eighthGraders")).toBe("Nyolcadikosoknak");
    expect(translator("en")("nav.eighthGraders")).toBe("For 8th graders");
  });

  test("translator falls back to the key for unknown paths", () => {
    expect(translator("hu")("nav.missing")).toBe("nav.missing");
    expect(translator("en")("site.missing.deep")).toBe("site.missing.deep");
  });

  test("translator falls back to Hungarian when English is missing", () => {
    const en = section("en", "footer");
    const hu = section("hu", "footer");
    const saved = en.copyright;
    delete en.copyright;
    try {
      expect(translator("en")("footer.copyright")).toBe(hu.copyright);
    } finally {
      en.copyright = saved;
    }
  });

  test("navigation messages contain only the live keys", () => {
    const expected = [
      "calendar",
      "contact",
      "documents",
      "eighthGraders",
      "kreta",
      "mail",
      "openMenu",
      "privacy",
      "privacyNotice",
      "staff",
      "substitutions",
      "timetable",
    ];
    for (const locale of ["hu", "en"] as const) {
      const nav = section(locale, "nav");
      expect(Object.keys(nav).sort()).toEqual(expected);
      for (const key of expected) expect(typeof nav[key]).toBe("string");
    }
  });
});

describe("Budapest date parts", () => {
  test("budapestDateParts converts across the UTC midnight boundary", () => {
    expect(budapestDateParts(new Date("2025-12-31T23:30:00Z"))).toEqual({
      year: 2026,
      month: 1,
      day: 1,
    });
    expect(budapestDateParts(new Date("2026-12-06T22:30:00Z"))).toEqual({
      year: 2026,
      month: 12,
      day: 6,
    });
  });

  test("yearsSinceFounding changes on December 7 in Budapest time", () => {
    expect(yearsSinceFounding(new Date("2026-12-06T22:30:00Z"))).toBe(146);
    expect(yearsSinceFounding(new Date("2026-12-06T23:30:00Z"))).toBe(147);
  });

  test("yearsSinceFounding stays at the prior count after the Budapest year boundary", () => {
    expect(yearsSinceFounding(new Date("2026-12-31T23:30:00Z"))).toBe(147);
    expect(yearsSinceFounding(new Date("2027-12-07T00:00:00Z"))).toBe(148);
  });

  test("dateTag keeps invalid input handling", () => {
    expect(dateTag("not-a-date", "hu")).toBe("");
  });
});

describe("navigation and footer data invariants", () => {
  test("menu structure matches across locales", () => {
    expect(MENUS.hu).toHaveLength(MENUS.en.length);
    for (let index = 0; index < MENUS.hu.length; index += 1) {
      const huItem = MENUS.hu[index];
      const enItem = MENUS.en[index];
      expect("children" in huItem).toBe("children" in enItem);
      expect(enItem.label.length).toBeGreaterThan(0);
      const huLeaves = "children" in huItem ? huItem.children : [huItem];
      const enLeaves = "children" in enItem ? enItem.children : [enItem];
      expect(enLeaves).toHaveLength(huLeaves.length);
      for (let leafIndex = 0; leafIndex < huLeaves.length; leafIndex += 1) {
        const huLeaf = huLeaves[leafIndex];
        const enLeaf = enLeaves[leafIndex];
        expect(huLeaf.href.startsWith("/")).toBe(true);
        expect(enLeaf.label.length).toBeGreaterThan(0);
        expect(localizedHref("en", huLeaf.href, TRANSLATIONS)).toBe(enLeaf.href);
      }
    }
  });

  test("footer groups derive from the menu columns", () => {
    const hu = footerGroups("hu");
    const en = footerGroups("en");
    expect(hu.map((column) => column.label)).toEqual(["Oktatás", "Vizsga", "Egyéb"]);
    expect(en.map((column) => column.label)).toEqual(["Education", "Exams", "Other"]);
    expect(hu.map((column) => column.links.length)).toEqual([6, 5, 8]);
    expect(en.map((column) => column.links.length)).toEqual([6, 5, 8]);
    for (let columnIndex = 0; columnIndex < hu.length; columnIndex += 1) {
      const huLinks = hu[columnIndex].links;
      const enLinks = en[columnIndex].links;
      for (let linkIndex = 0; linkIndex < huLinks.length; linkIndex += 1) {
        const huLink = huLinks[linkIndex];
        const enLink = enLinks[linkIndex];
        expect(huLink.label.length).toBeGreaterThan(0);
        expect(enLink.label.length).toBeGreaterThan(0);
        expect(localizedHref("en", huLink.href, TRANSLATIONS)).toBe(enLink.href);
      }
    }
  });

  test("footer preserves the HU health label casing and EN menu label", () => {
    const huHealth = footerGroups("hu")[2].links.find((link) => link.href === "/egeszsegugy");
    const enHealth = footerGroups("en")[2].links.find((link) => link.href === "/en/health-service");
    expect(huHealth?.label).toBe("Iskola-egészségügy");
    expect(enHealth?.label).toBe("School health service");
  });

  test("upper header keys all resolve in both locales", () => {
    for (const locale of ["hu", "en"] as const) {
      for (const link of upperLinks) {
        const label = translator(locale)(link.key);
        expect(label).not.toBe(link.key);
        expect(label.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("news pagination and category links", () => {
  test("parseNewsPage clamps invalid and huge oldal values", () => {
    expect(parseNewsPage(null)).toBe(1);
    expect(parseNewsPage("")).toBe(1);
    expect(parseNewsPage("0")).toBe(1);
    expect(parseNewsPage("-4")).toBe(1);
    expect(parseNewsPage("abc")).toBe(1);
    expect(parseNewsPage("Infinity")).toBe(1);
    expect(parseNewsPage("2.9")).toBe(2);
    expect(parseNewsPage("999999999999999999999999999")).toBe(MAX_NEWS_PAGE);
    expect(parseNewsPage("1001")).toBe(MAX_NEWS_PAGE);
  });

  test("category helpers ignore inherited object properties", () => {
    expect(categoryPage("Versenyeredmény")).toBe("/versenyeredmeny");
    expect(categoryPage("toString")).toBeUndefined();
    expect(categoryPage("__proto__")).toBeUndefined();
    expect(categoryPage("constructor")).toBeUndefined();
    expect(categoryHref("Versenyeredmény")).toBe("/versenyeredmeny");
    expect(categoryHref("toString")).toBe("/hirek?kategoria=toString");
    expect(categoryHref("__proto__")).toBe("/hirek?kategoria=__proto__");
    expect(categoryHref("constructor")).toBe("/hirek?kategoria=constructor");
    expect(categoryHref("Hírek és események")).toBe(
      "/hirek?kategoria=H%C3%ADrek%20%C3%A9s%20esem%C3%A9nyek",
    );
  });
});
