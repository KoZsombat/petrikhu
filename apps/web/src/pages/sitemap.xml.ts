import type { APIRoute } from "astro";
import { getPosts, type PostSummary } from "../lib/api";
import { postHref } from "../lib/news";
import { absoluteUrl, escapeXml } from "../lib/seo";

export const prerender = false;

export const SITEMAP_CACHE_TTL_MS = 60 * 60 * 1000;
export const SITEMAP_CACHE_CONTROL = "public, max-age=3600";

export const EN_ROUTES = [
  "/en",
  "/en/about-us",
  "/en/additional-qualification",
  "/en/admissions",
  "/en/chemistry-sector",
  "/en/community-service",
  "/en/competition-results",
  "/en/contact",
  "/en/documents",
  "/en/dormitory-options",
  "/en/environmental-sector",
  "/en/evening-classes",
  "/en/general-education",
  "/en/health-service",
  "/en/in-memoriam",
  "/en/it-sector",
  "/en/jobs",
  "/en/languagecert-exams",
  "/en/meals",
  "/en/permanent-eco-school",
  "/en/privacy",
  "/en/privacy-notice",
  "/en/projects",
  "/en/school-leaving-exam",
  "/en/sectoral-basic-exam",
  "/en/staff",
  "/en/summer-internships",
  "/en/vocational-exam",
  "/en/vocational-training",
] as const;

export const STATIC_ROUTES: readonly string[] = [
  "/",
  "/adatkezelesi-tajekoztato",
  "/adatvedelem",
  "/agazati-alapvizsga",
  "/allas",
  "/bemutatkozas",
  "/dokumentumtar",
  "/ebed",
  "/egeszsegugy",
  "/elerhetoseg",
  "/erettsegi-vizsga",
  "/esti-munkarend",
  "/hirek",
  "/in-memoriam",
  "/informatika-agazat",
  "/kollegiumi-lehetosegek",
  "/kornyezetvedelem-agazat",
  "/kozoktatas",
  "/kozossegi-szolgalat",
  "/languagecert-vizsgak",
  "/mellek-szakkepesites",
  "/nyari-gyakorlatok",
  "/nyolcadikos",
  "/orokos-okoiskola",
  "/projekt",
  "/szakmai-vizsga",
  "/tanari-kar",
  "/technikusi-kepzesek",
  "/vegyipar-agazat",
  "/versenyeredmeny",
  ...EN_ROUTES,
];

const urlEntry = (
  loc: string,
  options: { lastmod?: string; changefreq?: string; priority?: string } = {},
) => `  <url>
    <loc>${escapeXml(absoluteUrl(loc))}</loc>${
      options.lastmod ? `\n    <lastmod>${options.lastmod}</lastmod>` : ""
    }${options.changefreq ? `\n    <changefreq>${options.changefreq}</changefreq>` : ""}${
      options.priority ? `\n    <priority>${options.priority}</priority>` : ""
    }
  </url>`;

export function renderSitemap(entries: string[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`;
}

export interface SitemapDependencies {
  loadPosts?: (query: { limit?: number; offset?: number }) => Promise<{
    posts: PostSummary[];
    total: number;
  }>;
  now?: () => number;
  staticRoutes?: readonly string[];
}

export function createSitemapHandler(
  dependencies: SitemapDependencies = {},
): () => Promise<Response> {
  const loadPosts = dependencies.loadPosts ?? getPosts;
  const now = dependencies.now ?? Date.now;
  const staticRoutes = dependencies.staticRoutes ?? STATIC_ROUTES;
  let cached: { xml: string; createdAt: number } | null = null;

  const respond = (xml: string, cacheControl: string) =>
    new Response(xml, {
      headers: {
        "content-type": "application/xml; charset=utf-8",
        "cache-control": cacheControl,
      },
    });

  return async () => {
    const timestamp = now();

    if (cached && timestamp - cached.createdAt < SITEMAP_CACHE_TTL_MS) {
      return respond(cached.xml, SITEMAP_CACHE_CONTROL);
    }

    const staticEntries = [...staticRoutes].sort().map((path) =>
      urlEntry(path, {
        changefreq: path === "/" || path === "/hirek" ? "daily" : "monthly",
        priority: path === "/" ? "1.0" : path === "/hirek" ? "0.9" : "0.6",
      }),
    );
    const postEntries: string[] = [];
    let complete = true;

    try {
      let offset = 0;
      let total = Number.POSITIVE_INFINITY;

      while (offset < total) {
        const result = await loadPosts({ limit: 50, offset });
        total = result.total;

        if (result.posts.length === 0) {
          if (offset < total) complete = false;
          break;
        }

        for (const post of result.posts) {
          postEntries.push(
            urlEntry(postHref(post.slug), {
              lastmod: post.updatedAt.slice(0, 10),
              changefreq: "weekly",
              priority: "0.7",
            }),
          );
        }

        offset += result.posts.length;
      }
    } catch (error) {
      complete = false;
      console.error("Sitemap: posts unavailable", error);
    }

    const entries = complete ? [...staticEntries, ...postEntries] : staticEntries;
    const xml = renderSitemap(entries);

    if (!complete) return respond(xml, "no-store");

    cached = { xml, createdAt: timestamp };
    return respond(xml, SITEMAP_CACHE_CONTROL);
  };
}

export const GET: APIRoute = createSitemapHandler();
