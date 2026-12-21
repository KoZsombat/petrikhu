import { safeMediaReference } from "@petrikhu/contracts";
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

export function firstBodyImage(...contents: Array<string | null | undefined>) {
  for (const content of contents) {
    const src = content?.match(IMG_SRC)?.[1];
    if (src) return src;
  }
  return undefined;
}

export const PER_PAGE = 10;

export function toNewsRow(post: PostSummary, locale: Locale = "hu"): NewsRowData {
  const image = safeMediaReference(post.image);
  return {
    title: post.title,
    excerpt: post.excerpt,
    date: dateTag(post.publishedAt, locale),
    category: post.category || undefined,
    image: image ? { src: image, alt: post.title } : undefined,
    href: `/hirek/${post.slug}`,
  };
}
