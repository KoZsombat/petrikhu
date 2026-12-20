import { sanitizePostHtml } from "./sanitize";

export const boundedOffset = (value: number, max = 10_000): number =>
  Math.min(Math.max(0, Math.trunc(value)), max);

export const sanitizePostUpdate = <T extends object>(
  input: T & { contentHtml?: string | null },
): T => {
  const contentHtml = input.contentHtml;
  if (contentHtml === undefined) return input;
  return { ...input, contentHtml: sanitizePostHtml(contentHtml) } as T;
};
