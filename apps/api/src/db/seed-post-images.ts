/**
 * Give published posts without a cover image the first image of their body.
 *
 * The old WordPress posts often had no featured image, so the snapshot left `posts.image` empty and
 * the news lists rendered the striped placeholder even though the article itself contains a photo.
 * This backfill copies the first local `/api/media/...` image of the body into `image`. It is
 * idempotent (only null images are touched) and runs after `seedMedia`, so legacy refs are already
 * rewritten to media endpoints.
 */
import { sql } from "drizzle-orm";
import { db } from "./index";
import { posts } from "./schema";
import { relativizeMedia } from "../lib/media-url";

const IMG = /<img\b[^>]*\bsrc="([^"]+)"/gi;

function firstMediaImage(html: string | null): string | null {
  if (!html) return null;
  for (const match of html.matchAll(IMG)) {
    const src = relativizeMedia(match[1] ?? "");
    if (src?.startsWith("/api/media/")) return src;
  }
  return null;
}

export async function seedPostImages() {
  const rows = await db
    .select({
      slug: posts.slug,
      image: posts.image,
      contentHtml: posts.contentHtml,
      content: posts.content,
    })
    .from(posts)
    .where(sql`${posts.status} = 'published' AND ${posts.image} IS NULL`);

  const updates = rows.flatMap((row) => {
    const image =
      firstMediaImage(row.contentHtml) ?? firstMediaImage(row.content);
    return image ? [{ slug: row.slug, image }] : [];
  });

  for (let index = 0; index < updates.length; index += 100) {
    const payload = JSON.stringify(updates.slice(index, index + 100));
    await db.execute(sql`
      UPDATE posts AS p
      SET image = v.image
      FROM jsonb_to_recordset(${payload}::jsonb) AS v(slug text, image text)
      WHERE p.slug = v.slug AND p.image IS NULL
    `);
  }

  console.log(`Cover images set from post bodies: ${updates.length}.`);
}
