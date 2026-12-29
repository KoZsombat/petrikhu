import { describe, expect, test } from "bun:test";
import {
  isSkippedAttributeElement,
  isSkippedTextParent,
  translateValue,
} from "../src/lib/i18n";

const fakeElement = (
  options: {
    isContentEditable?: boolean;
    matches?: string[];
  } = {},
): Element =>
  ({
    isContentEditable: options.isContentEditable ?? false,
    closest(selector: string) {
      const tokens = options.matches ?? [];
      return tokens.some((token) => selector.includes(token))
        ? (this as unknown as Element)
        : null;
    },
  }) as unknown as Element;

describe("i18n translation skip rules", () => {
  test("skips text inside data-no-translate, contenteditable and form controls", () => {
    expect(isSkippedTextParent(fakeElement({ matches: ["[data-no-translate]"] }))).toBe(true);
    expect(isSkippedTextParent(fakeElement({ isContentEditable: true }))).toBe(true);
    expect(isSkippedTextParent(fakeElement({ matches: ["[contenteditable]"] }))).toBe(true);
    expect(isSkippedTextParent(fakeElement({ matches: ["input"] }))).toBe(true);
    expect(isSkippedTextParent(fakeElement({ matches: ["textarea"] }))).toBe(true);
    expect(isSkippedTextParent(fakeElement({ matches: ["select"] }))).toBe(true);
    expect(isSkippedTextParent(null)).toBe(true);
  });

  test("translates text in ordinary admin chrome", () => {
    expect(isSkippedTextParent(fakeElement())).toBe(false);
    expect(isSkippedAttributeElement(fakeElement())).toBe(false);
  });

  test("skips attributes in no-translate and editable regions but keeps control labels", () => {
    expect(isSkippedAttributeElement(fakeElement({ matches: ["[data-no-translate]"] }))).toBe(true);
    expect(isSkippedAttributeElement(fakeElement({ matches: ["[contenteditable]"] }))).toBe(true);
    expect(isSkippedAttributeElement(fakeElement({ isContentEditable: true }))).toBe(true);
    expect(isSkippedAttributeElement(fakeElement({ matches: ["input"] }))).toBe(false);
  });
});

describe("i18n dynamic and fixed strings", () => {
  test("translates admin chrome and dynamic delete labels to English", () => {
    expect(translateValue("Hírek", "en")).toBe("News");
    expect(translateValue("Ugrás a tartalomra", "en")).toBe("Skip to content");
    expect(translateValue("Kép keresése…", "en")).toBe("Search images…");
    expect(translateValue("Dokumentum keresése", "en")).toBe("Search documents");
    expect(translateValue("Törlés: logo.png", "en")).toBe("Delete: logo.png");
    expect(translateValue("JPEG, PNG, WebP, AVIF, GIF · max 25 MB", "en")).toBe(
      "JPEG, PNG, WebP, AVIF, GIF · max 25 MB",
    );
  });

  test("localizes contract validation messages in Hungarian mode", () => {
    expect(translateValue("Use lowercase letters, numbers and dashes", "hu")).toBe(
      "Csak kisbetűk, számok és kötőjelek használhatók",
    );
    expect(translateValue("Unknown permission", "hu")).toBe("Ismeretlen jogosultság");
    expect(translateValue("Too small: expected string to have >=1 characters", "hu")).toBe(
      "Túl rövid: legalább 1 karakter szükséges",
    );
    expect(translateValue("Invalid email address", "hu")).toBe("Érvénytelen e-mail cím");
  });
});
