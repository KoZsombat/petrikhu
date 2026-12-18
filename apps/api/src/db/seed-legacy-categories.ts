/**
 * Backfill the secondary categories of the old WordPress site.
 *
 * The content snapshot kept one primary category per post (`posts.category`), but the old category
 * archives used every assigned term. Re-fetch the memberships from the legacy site and store the
 * secondary terms in `posts.extraCategories`, so `/hirek?kategoria=` and the dedicated category
 * pages list the same posts the old archives did. Runs once with the content seed and skips
 * silently when the legacy site or its REST API is unreachable.
 */
import { sql } from "drizzle-orm";
import { db } from "./index";
import { posts } from "./schema";

const LEGACY_BASE = (
  process.env.LEGACY_MEDIA_BASE_URL ?? "https://petrik.hu"
).replace(/\/+$/, "");

interface WpCategory {
  id: number;
  name: string;
}

interface WpPost {
  slug: string;
  categories: number[];
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${LEGACY_BASE}${path}`, {
    headers: { "user-agent": "petrikhu-seed/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${path}`);
  return response.json() as Promise<T>;
}

export async function seedLegacyCategories() {
  try {
    const categories = await getJson<WpCategory[]>(
      "/wp-json/wp/v2/categories?per_page=100&_fields=id,name",
    );
    if (!Array.isArray(categories) || categories.length === 0) {
      throw new Error("empty category list");
    }
    const nameById = new Map(categories.map((entry) => [entry.id, entry.name]));

    const memberships = new Map<string, number[]>();
    for (let page = 1; page <= 10; page += 1) {
      const batch = await getJson<WpPost[]>(
        `/wp-json/wp/v2/posts?per_page=100&page=${page}&_fields=slug,categories`,
      );
      if (!Array.isArray(batch) || batch.length === 0) break;
      for (const post of batch) {
        if (post?.slug) memberships.set(post.slug, post.categories ?? []);
      }
      if (batch.length < 100) break;
    }

    if (memberships.size === 0) throw new Error("no post memberships");

    const rows = await db
      .select({
        slug: posts.slug,
        category: posts.category,
        extraCategories: posts.extraCategories,
      })
      .from(posts);

    const updates = rows.flatMap((row) => {
      const ids = memberships.get(row.slug);
      if (!ids) return [];

      const extras = [...new Set(ids.map((id) => nameById.get(id)))]
        .filter((name): name is string => Boolean(name))
        .filter((name) => name !== row.category)
        .sort((a, b) => a.localeCompare(b, "hu"));

      const current = row.extraCategories ?? [];
      const unchanged =
        current.length === extras.length &&
        current.every((value, index) => value === extras[index]);

      return unchanged ? [] : [{ slug: row.slug, extras }];
    });

    for (let index = 0; index < updates.length; index += 100) {
      const payload = JSON.stringify(updates.slice(index, index + 100));
      await db.execute(sql`
        UPDATE posts AS p
        SET "extraCategories" = v.extras
        FROM jsonb_to_recordset(${payload}::jsonb) AS v(slug text, extras text[])
        WHERE p.slug = v.slug
      `);
    }

    console.log(`Legacy categories set on ${updates.length} posts.`);
  } catch (error) {
    console.warn(
      `Legacy categories unavailable: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
