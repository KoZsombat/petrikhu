import { describe, expect, test } from "bun:test";
import { proxyPublicApi, type ProxyFetch } from "../src/middleware";

describe("web API proxy failures", () => {
  test("search proxy returns JSON 502 when the upstream API is unavailable", async () => {
    const url = new URL("http://localhost/api/posts?q=matematika");
    const request = new Request(url, { method: "GET" });
    const failingFetch: ProxyFetch = async () => {
      throw new Error("connect ECONNREFUSED");
    };

    const response = await proxyPublicApi(
      request,
      url,
      "http://api.internal:3001",
      failingFetch,
    );

    expect(response.status).toBe(502);
    expect(response.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ error: "API unavailable" });
  });

  test("disallowed API paths do not reach the upstream", async () => {
    const url = new URL("http://localhost/api/admin/users");
    const request = new Request(url, { method: "POST" });
    let called = false;
    const fetchImpl: ProxyFetch = async () => {
      called = true;
      return new Response("{}", { status: 200 });
    };

    const response = await proxyPublicApi(request, url, "http://api.internal", fetchImpl);

    expect(response.status).toBe(404);
    expect(called).toBe(false);
  });

  test("forwards public search requests and returns upstream JSON", async () => {
    const url = new URL("http://localhost/api/posts?q=matematika");
    const request = new Request(url, { method: "GET" });
    let requested = "";
    const fetchImpl: ProxyFetch = async (input) => {
      requested = input;
      return new Response(JSON.stringify({ posts: [], total: 0 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    const response = await proxyPublicApi(request, url, "http://api.internal", fetchImpl);

    expect(requested).toBe("http://api.internal/api/posts?q=matematika");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ posts: [], total: 0 });
  });
});
