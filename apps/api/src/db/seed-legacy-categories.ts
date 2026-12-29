import { sql } from "drizzle-orm";
import { db } from "./index";
import { postCategories, posts } from "./schema";
import {
  legacyFetch,
  missingCategoryRows,
  updateInBatches,
} from "./seed-utils";

interface WpCategory {
  id: number;
  name: string;
}

interface WpPost {
  slug: string;
  categories: number[];
}

async function getJson<T>(path: string): Promise<T> {
  const response = await legacyFetch(path, 30_000);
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

    await updateInBatches(
      updates,
      (payload) => db.execute(sql`
        UPDATE posts AS p
        SET "extraCategories" = v.extras
        FROM jsonb_to_recordset(${payload}::jsonb) AS v(slug text, extras text[])
        WHERE p.slug = v.slug
      `),
    );

    const legacyTitles = new Set<string>();
    for (const row of rows) {
      const ids = memberships.get(row.slug);
      if (!ids) continue;
      for (const id of ids) {
        const name = nameById.get(id);
        if (name) legacyTitles.add(name);
      }
    }

    const existingCategories = await db
      .select({
        id: postCategories.id,
        slug: postCategories.slug,
        title: postCategories.title,
        sortOrder: postCategories.sortOrder,
      })
      .from(postCategories);
    const startOrder =
      existingCategories.reduce(
        (max, category) => Math.max(max, category.sortOrder),
        -1,
      ) + 1;
    const newCategories = missingCategoryRows(
      legacyTitles,
      existingCategories,
      startOrder,
    );

    if (newCategories.length > 0) {
      await db.insert(postCategories).values(newCategories).onConflictDoNothing();
      console.log(`Legacy categories added to filter list: ${newCategories.length}.`);
    }

    console.log(`Legacy categories set on ${updates.length} posts.`);
  } catch (error) {
    console.warn(
      `Legacy categories unavailable: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
