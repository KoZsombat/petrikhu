import { describe, expect, test } from "bun:test";
import { isPublicApiRequest, PROXY_REQUEST_SKIP } from "../src/lib/api-proxy";

describe("public web API allowlist", () => {
  test("allows only public GET/HEAD routes", () => {
    expect(isPublicApiRequest("GET", "/api/posts")).toBe(true);
    expect(isPublicApiRequest("HEAD", "/api/posts/hello-world")).toBe(true);
    expect(isPublicApiRequest("GET", "/api/post-categories")).toBe(true);
    expect(isPublicApiRequest("GET", "/api/teachers")).toBe(true);
    expect(isPublicApiRequest("GET", "/api/documents")).toBe(true);
    expect(isPublicApiRequest("GET", "/api/stats")).toBe(true);
    expect(isPublicApiRequest("GET", "/api/media/abc")).toBe(true);
    expect(isPublicApiRequest("POST", "/api/posts")).toBe(false);
    expect(isPublicApiRequest("GET", "/api/admin/users")).toBe(false);
    expect(isPublicApiRequest("GET", "/api/auth/session")).toBe(false);
    expect(isPublicApiRequest("GET", "/api/me/permissions")).toBe(false);
    expect(isPublicApiRequest("GET", "/openapi.json")).toBe(false);
    expect(isPublicApiRequest("GET", "/docs")).toBe(false);
    expect(isPublicApiRequest("GET", "/api/media/abc/extra")).toBe(false);
  });

  test("strips client proxy headers before forwarding", () => {
    for (const header of [
      "cf-connecting-ip",
      "x-forwarded-for",
      "x-forwarded-proto",
      "x-real-ip",
    ]) {
      expect(PROXY_REQUEST_SKIP.includes(header)).toBe(true);
    }
  });
});
