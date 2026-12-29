export const LEGACY_BASE = (
  process.env.LEGACY_MEDIA_BASE_URL ?? "https://petrik.hu"
).replace(/\/+$/, "");

const SEED_USER_AGENT = "petrikhu-seed/1.0";

export const legacyFetch = (
  path: string,
  timeoutMs: number,
  headers: Record<string, string> = {},
) =>
  fetch(`${LEGACY_BASE}${path}`, {
    headers: { "user-agent": SEED_USER_AGENT, ...headers },
    signal: AbortSignal.timeout(timeoutMs),
  });

export const slugifyCategory = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "category";

export interface CategoryRow {
  id: string;
  slug: string;
  title: string;
  sortOrder: number;
}

export const missingCategoryRows = (
  titles: Iterable<string>,
  existing: readonly Pick<CategoryRow, "id" | "slug" | "title">[],
  startOrder: number,
): CategoryRow[] => {
  const used = new Set<string>();
  const knownTitles = new Set<string>();
  for (const category of existing) {
    used.add(category.id);
    used.add(category.slug);
    knownTitles.add(category.title);
  }

  return [...new Set(titles)]
    .filter((title) => title && !knownTitles.has(title))
    .sort((a, b) => a.localeCompare(b, "hu"))
    .map((title, index) => {
      const base = slugifyCategory(title);
      let slug = base;
      let suffix = 2;
      while (used.has(slug)) slug = `${base}-${suffix++}`;
      used.add(slug);
      return {
        id: slug,
        slug,
        title,
        sortOrder: startOrder + index,
      };
    });
};

export async function updateInBatches<T>(
  updates: T[],
  run: (payload: string) => Promise<unknown>,
): Promise<void> {
  for (let index = 0; index < updates.length; index += 100) {
    await run(JSON.stringify(updates.slice(index, index + 100)));
  }
}
