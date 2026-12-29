import { describe, expect, test } from "bun:test";
import { referencesMedia } from "../src/lib/media-references";

describe("referencesMedia", () => {
  test("matches both media URL forms with exact id boundaries", () => {
    expect(referencesMedia("/api/media/abc", "abc")).toBe(true);
    expect(referencesMedia("/media/abc", "abc")).toBe(true);
    expect(referencesMedia("https://petrik.hu/api/media/abc", "abc")).toBe(true);
    expect(referencesMedia("https://petrik.hu/media/legacy-0123abcd", "legacy-0123abcd")).toBe(true);
    expect(referencesMedia('src="/api/media/abc?size=large"', "abc")).toBe(true);
    expect(referencesMedia('src="/media/abc#top"', "abc")).toBe(true);
  });

  test("does not match prefix, substring or length-extended ids", () => {
    expect(referencesMedia("/api/media/abc", "ab")).toBe(false);
    expect(referencesMedia("/api/media/abc", "bc")).toBe(false);
    expect(referencesMedia("/api/media/abcd", "abc")).toBe(false);
    expect(referencesMedia("/media/abcd", "abc")).toBe(false);
    expect(referencesMedia("/api/media/abc-def", "abc")).toBe(false);
    expect(referencesMedia("/api/media/abc.png", "abc")).toBe(false);
    expect(referencesMedia("/api/media/abc/extra", "abc")).toBe(false);
    expect(referencesMedia("/api/media/abc%20", "abc")).toBe(false);
  });

  test("ignores empty input and escapes regex characters in ids", () => {
    expect(referencesMedia(null, "abc")).toBe(false);
    expect(referencesMedia(undefined, "abc")).toBe(false);
    expect(referencesMedia("", "abc")).toBe(false);
    expect(referencesMedia("/api/media/abc", "")).toBe(false);
    expect(referencesMedia("/api/media/abc", "a.b")).toBe(false);
    expect(referencesMedia("/api/media/axb", "a.b")).toBe(false);
    expect(referencesMedia("/api/media/a.b", "a.b")).toBe(true);
  });
});
