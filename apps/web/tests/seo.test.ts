import { describe, expect, test } from "bun:test";
import type { APIRoute } from "astro";
import type { PublicPost, PublicPostSummary } from "@petrikhu/contracts";
import { newsListHref, postHref, toNewsRow } from "../src/lib/news";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  isIndexablePage,
  SITE_URL,
  websiteJsonLd,
} from "../src/lib/seo";
import { GET as robotsGet, robotsTxt } from "../src/pages/robots.txt";
import { createRssHandler } from "../src/pages/rss.xml";
import {
  createSitemapHandler,
  EN_ROUTES,
  SITEMAP_CACHE_CONTROL,
  SITEMAP_CACHE_TTL_MS,
  STATIC_ROUTES,
} from "../src/pages/sitemap.xml";

const runRoute = (route: APIRoute) =>
  (route as unknown as () => Response | Promise<Response>)();

const summary = (slug: string): PublicPostSummary => ({
  id: `id-${slug}`,
  title: `Title ${slug}`,
  slug,
  excerpt: `Excerpt ${slug}`,
  category: "Hírek",
  image: null,
  gallery: [],
  publishedAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
});

const post = (slug: string): PublicPost => ({
  ...summary(slug),
  content: "Body",
  contentHtml: null,
});

describe("structured data and indexing helpers", () => {
  test("website JSON-LD no longer advertises a search action", () => {
    const data = websiteJsonLd();
    expect("potentialAction" in data).toBe(false);
    const serialized = JSON.stringify(data);
    expect(serialized).not.toContain("SearchAction");
    expect(serialized).not.toContain("/kereses");
  });

  test("article JSON-LD encodes legacy emoji slugs", () => {
    const data = articleJsonLd(post("%f0%9f%8e%89"));
    expect(data.url).toBe(`${SITE_URL}/hirek/%25f0%259f%258e%2589`);
    expect(data["@id"]).toBe(`${SITE_URL}/hirek/%25f0%259f%258e%2589#article`);
  });

  test("breadcrumb JSON-LD includes item URLs for non-last linked crumbs", () => {
    const data = breadcrumbJsonLd([
      { label: "Kezdőlap", href: "/" },
      { label: "Hírek", href: "/hirek" },
      { label: "Cikk" },
    ]);
    expect(data.itemListElement[0]).toMatchObject({ item: `${SITE_URL}/` });
    expect(data.itemListElement[1]).toMatchObject({ item: `${SITE_URL}/hirek` });
    expect(data.itemListElement[2]).not.toHaveProperty("item");
  });

  test("noindex and 404 pages suppress canonical and alternate metadata", () => {
    expect(isIndexablePage({ status: 200, pathname: "/hirek" })).toBe(true);
    expect(isIndexablePage({ noindex: true, status: 200, pathname: "/hirek" })).toBe(false);
    expect(isIndexablePage({ status: 404, pathname: "/hirek/missing" })).toBe(false);
    expect(isIndexablePage({ status: 200, pathname: "/404" })).toBe(false);
    expect(isIndexablePage({ status: 200, pathname: "/en/404" })).toBe(false);
  });
});

describe("encoded post and news links", () => {
  test("encodes each slug segment without double-decoding legacy encodings", () => {
    expect(postHref("hello-world")).toBe("/hirek/hello-world");
    expect(postHref("🎉")).toBe("/hirek/%F0%9F%8E%89");
    expect(postHref("%f0%9f%8e%89")).toBe("/hirek/%25f0%259f%258e%2589");
    expect(postHref("nested/slug")).toBe("/hirek/nested/slug");
  });

  test("news rows use the encoded href and news list URLs keep category encoding", () => {
    expect(toNewsRow(summary("%f0%9f%8e%89")).href).toBe("/hirek/%25f0%259f%258e%2589");
    expect(newsListHref()).toBe("/hirek");
    expect(newsListHref("Hírek és események", 2)).toBe(
      "/hirek?kategoria=H%C3%ADrek%20%C3%A9s%20esem%C3%A9nyek&oldal=2",
    );
  });
});

describe("robots policy", () => {
  test("allows noindex pages to be crawled while blocking the API", () => {
    const body = robotsTxt();
    expect(body).toContain("Allow: /");
    expect(body).toContain("Disallow: /api/");
    expect(body).not.toContain("Disallow: /kereses");
    expect(body).not.toContain("Disallow: /404");
    expect(body).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  test("route returns the same robots.txt with cache headers", async () => {
    const response = await runRoute(robotsGet);
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
    expect(await response.text()).toBe(robotsTxt());
  });
});

describe("RSS feed", () => {
  test("encodes legacy emoji slugs in item links", async () => {
    const handler = createRssHandler({
      loadPosts: async () => ({ posts: [summary("%f0%9f%8e%89")], total: 1 }),
      now: () => new Date("2026-01-03T00:00:00.000Z"),
    });
    const response = await handler();
    expect(response.headers.get("cache-control")).toBe("public, max-age=1800");
    const body = await response.text();
    expect(body).toContain(
      `<link>${SITE_URL}/hirek/%25f0%259f%258e%2589</link>`,
    );
    expect(body).toContain("<lastBuildDate>Sat, 03 Jan 2026 00:00:00 GMT</lastBuildDate>");
  });

  test("does not cache an empty feed when the API fails", async () => {
    const handler = createRssHandler({
      loadPosts: async () => {
        throw new Error("API down");
      },
    });
    const response = await handler();
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).toContain('<rss version="2.0"');
  });
});

describe("sitemap routes and resilience", () => {
  test("static route list includes EN pages and excludes noindex routes", () => {
    for (const route of EN_ROUTES) {
      expect(STATIC_ROUTES).toContain(route);
    }
    expect(STATIC_ROUTES).not.toContain("/kereses");
    expect(STATIC_ROUTES).not.toContain("/404");
    expect(STATIC_ROUTES).not.toContain("/en/404");
    expect(STATIC_ROUTES).toContain("/hirek");
  });

  test("caches a successful XML response and encodes post slugs", async () => {
    let calls = 0;
    let current = 1000;
    const handler = createSitemapHandler({
      staticRoutes: ["/", "/en"],
      now: () => current,
      loadPosts: async () => {
        calls += 1;
        return { posts: [summary("🎉")], total: 1 };
      },
    });

    const first = await handler();
    expect(first.headers.get("cache-control")).toBe(SITEMAP_CACHE_CONTROL);
    const firstBody = await first.text();
    expect(firstBody).toContain(`<loc>${SITE_URL}/hirek/%F0%9F%8E%89</loc>`);
    expect(firstBody).toContain(`<loc>${SITE_URL}/en</loc>`);
    expect(calls).toBe(1);

    current += 60_000;
    const cached = await handler();
    expect(cached.headers.get("cache-control")).toBe(SITEMAP_CACHE_CONTROL);
    expect(await cached.text()).toBe(firstBody);
    expect(calls).toBe(1);

    current += SITEMAP_CACHE_TTL_MS;
    await handler();
    expect(calls).toBe(2);
  });

  test("does not cache degraded or partial sitemap results", async () => {
    let calls = 0;
    let failing = true;
    const handler = createSitemapHandler({
      staticRoutes: ["/", "/en"],
      now: () => 5000,
      loadPosts: async ({ offset = 0 }) => {
        calls += 1;
        if (failing && offset > 0) throw new Error("API down");
        if (offset === 0) return { posts: [summary("first")], total: 2 };
        return { posts: [summary("second")], total: 2 };
      },
    });

    const degraded = await handler();
    expect(degraded.headers.get("cache-control")).toBe("no-store");
    const degradedBody = await degraded.text();
    expect(degradedBody).toContain(`<loc>${SITE_URL}/</loc>`);
    expect(degradedBody).not.toContain("first");
    expect(degradedBody).not.toContain("second");
    expect(calls).toBe(2);

    failing = false;
    const recovered = await handler();
    expect(recovered.headers.get("cache-control")).toBe(SITEMAP_CACHE_CONTROL);
    const recoveredBody = await recovered.text();
    expect(recoveredBody).toContain("/hirek/first");
    expect(recoveredBody).toContain("/hirek/second");
    expect(calls).toBe(4);
  });
});
