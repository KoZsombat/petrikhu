import { describe, expect, test } from "bun:test";
import { normalizeGalleryImages } from "../src/lib/gallery-extension";

describe("normalizeGalleryImages", () => {
  test("keeps legacy string URLs with empty alt text", () => {
    expect(normalizeGalleryImages(["/api/media/a", "/api/media/b"])).toEqual([
      { src: "/api/media/a", alt: "" },
      { src: "/api/media/b", alt: "" },
    ]);
  });

  test("keeps authored alt text and fills missing or invalid alt", () => {
    expect(
      normalizeGalleryImages([
        { src: "/api/media/a", alt: "Tantermi kép" },
        { src: "/api/media/b" },
        { src: "/api/media/c", alt: 42 },
      ]),
    ).toEqual([
      { src: "/api/media/a", alt: "Tantermi kép" },
      { src: "/api/media/b", alt: "" },
      { src: "/api/media/c", alt: "" },
    ]);
  });

  test("drops empty and malformed entries", () => {
    expect(normalizeGalleryImages([null, 3, "", { alt: "no source" }, { src: "" }])).toEqual([]);
    expect(normalizeGalleryImages("not-an-array")).toEqual([]);
  });
});
