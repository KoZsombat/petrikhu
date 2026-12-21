import { sql } from "drizzle-orm";
import { sanitizePostHtml } from "../lib/sanitize";
import { db } from "./index";
import { posts } from "./schema";
import { updateInBatches } from "./seed-utils";

const GALLERY = /<figure>\s*((?:<figure>[\s\S]*?<\/figure>\s*)+)<\/figure>/gi;

function convert(html: string): string {
  return html.replace(GALLERY, (match, inner: string) => {
    const sources = [...inner.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)]
      .map((entry) => entry[1])
      .filter((src) => !src.startsWith("data:"));

    if (sources.length < 2) return match;

    const data = JSON.stringify(sources).replace(/'/g, "&#39;");
    const images = sources
      .map((src) => `<img src="${src}" alt="" loading="lazy">`)
      .join("");

    return `<div data-gallery="" data-images='${data}' class="post-gallery">${images}</div>`;
  });
}

export async function seedLegacyGalleries() {
  const rows = await db
    .select({ id: posts.id, contentHtml: posts.contentHtml })
    .from(posts);

  const updates = rows.flatMap((row) => {
    if (!row.contentHtml) return [];
    const contentHtml = sanitizePostHtml(convert(row.contentHtml));
    if (contentHtml === row.contentHtml) return [];
    return [{ id: row.id, content_html: contentHtml }];
  });

  await updateInBatches(
    updates,
    (payload) => db.execute(sql`
      UPDATE posts AS p
      SET "contentHtml" = v.content_html
      FROM jsonb_to_recordset(${payload}::jsonb) AS v(id text, content_html text)
      WHERE p.id = v.id
    `),
  );

  console.log(`Legacy galleries adapted: ${updates.length} posts.`);
}
