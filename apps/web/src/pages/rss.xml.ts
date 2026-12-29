import type { APIRoute } from "astro";
import { getPosts, type PostSummary } from "../lib/api";
import { postHref } from "../lib/news";
import { absoluteUrl, escapeXml, SITE_NAME, SITE_URL } from "../lib/seo";

export const prerender = false;

export function renderRssXml(posts: PostSummary[], builtAt: Date = new Date()): string {
  const items = posts
    .map((post) => {
      const link = absoluteUrl(postHref(post.slug));
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>
      <category>${escapeXml(post.category)}</category>
      <description>${escapeXml(post.excerpt || post.title)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)} – Hírek</title>
    <link>${SITE_URL}/hirek</link>
    <description>${escapeXml(SITE_NAME)} hírei és közleményei.</description>
    <language>hu-HU</language>
    <lastBuildDate>${builtAt.toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

export interface RssDependencies {
  loadPosts?: (query: { limit?: number; offset?: number }) => Promise<{
    posts: PostSummary[];
    total: number;
  }>;
  now?: () => Date;
}

export function createRssHandler(
  dependencies: RssDependencies = {},
): () => Promise<Response> {
  const loadPosts = dependencies.loadPosts ?? getPosts;
  const now = dependencies.now ?? (() => new Date());

  return async () => {
    let posts: PostSummary[] = [];
    let failed = false;

    try {
      posts = (await loadPosts({ limit: 50 })).posts;
    } catch (error) {
      failed = true;
      console.error("RSS: posts unavailable", error);
    }

    return new Response(renderRssXml(posts, now()), {
      headers: {
        "content-type": "application/rss+xml; charset=utf-8",
        "cache-control": failed ? "no-store" : "public, max-age=1800",
      },
    });
  };
}

export const GET: APIRoute = createRssHandler();
