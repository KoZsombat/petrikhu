import { sql } from "drizzle-orm";
import { db } from "./index";
import { posts } from "./schema";
import { relativizeMedia } from "../lib/media-url";
import { updateInBatches } from "./seed-utils";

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

  await updateInBatches(
    updates,
    (payload) => db.execute(sql`
      UPDATE posts AS p
      SET image = v.image
      FROM jsonb_to_recordset(${payload}::jsonb) AS v(slug text, image text)
      WHERE p.slug = v.slug AND p.image IS NULL
    `),
  );

  console.log(`Cover images set from post bodies: ${updates.length}.`);
}
