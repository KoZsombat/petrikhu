import type { APIRoute } from "astro";
import { SITE_URL } from "../lib/seo";

export const prerender = false;

export function robotsTxt(): string {
  return `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`;
}

export const GET: APIRoute = () =>
  new Response(robotsTxt(), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
