import { describe, expect, test } from "bun:test";
import { mediaPath, relativizeMedia, relativizeMediaList } from "../apps/api/src/lib/media-url";

describe("media-url", () => {
  test("mediaPath is root-relative", () => {
    expect(mediaPath("abc")).toBe("/api/media/abc");
  });

  test("relativizeMedia strips any origin from stored media URLs", () => {
    expect(relativizeMedia("https://petrik.hu/api/media/123")).toBe("/api/media/123");
    expect(relativizeMedia("http://localhost:3001/api/media/abc")).toBe("/api/media/abc");
    expect(relativizeMedia("//cdn.example/api/media/x")).toBe("/api/media/x");
    expect(relativizeMedia("https://petrik.hu/img/hero.jpg")).toBe("https://petrik.hu/img/hero.jpg");
    expect(relativizeMedia(null)).toBeNull();
  });

  test("relativizeMediaList keeps list shape", () => {
    expect(relativizeMediaList(["https://a.test/api/media/1", "/img/x.png"])).toEqual([
      "/api/media/1",
      "/img/x.png",
    ]);
  });
});
