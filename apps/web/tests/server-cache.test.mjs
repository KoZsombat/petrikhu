import { describe, expect, test } from "bun:test";
import {
  requestHeaders,
  STATIC_CACHE_CONTROL,
  staticCacheControl,
} from "../server.mjs";

describe("static asset cache headers", () => {
  test("adds a long-lived cache for fonts, img and media", () => {
    for (const pathname of ["/fonts/archivo.woff2", "/img/hero.jpg", "/media/legacy.mp4"]) {
      expect(staticCacheControl(pathname)).toBe(STATIC_CACHE_CONTROL);
      expect(requestHeaders(pathname)["cache-control"]).toBe(STATIC_CACHE_CONTROL);
    }
  });

  test("does not override API or immutable Astro asset caching", () => {
    for (const pathname of [
      "/api/media/abc",
      "/api/posts",
      "/_astro/app.js",
      "/hirek",
    ]) {
      expect(staticCacheControl(pathname)).toBeNull();
      expect("cache-control" in requestHeaders(pathname)).toBe(false);
    }
  });

  test("keeps security headers on every request", () => {
    const headers = requestHeaders("/hirek");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  });
});
