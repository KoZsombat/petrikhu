import type { PostSummary } from "./api";
import { dateTag } from "./format";
import type { Locale } from "./i18n";

export interface NewsRowData {
  title: string;
  excerpt?: string;
  date: string;
  category?: string;
  image?: { src: string; alt: string };
  href: string;
}

const IMG_SRC = /<img\b[^>]*\bsrc="([^"]+)"/i;

/**
 * First image URL of a post body. Legacy posts without a featured image got their cover
 * backfilled from this image (see `apps/api/src/db/seed-post-images.ts`), so detail pages use
 * it to avoid rendering the same photo twice.
 */
export function firstBodyImage(...contents: Array<string | null | undefined>) {
  for (const content of contents) {
    const src = content?.match(IMG_SRC)?.[1];
    if (src) return src;
  }
  return undefined;
}

export const PER_PAGE = 10;

/** An API post → the row / card shape the news components render. */
export function toNewsRow(post: PostSummary, locale: Locale = "hu"): NewsRowData {
  return {
    title: post.title,
    excerpt: post.excerpt,
    date: dateTag(post.publishedAt, locale),
    category: post.category || undefined,
    image: post.image ? { src: post.image, alt: post.title } : undefined,
    href: `/hirek/${post.slug}`,
  };
}
