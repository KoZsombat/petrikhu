import { z } from "zod";

const ROOT_MEDIA_PATH = /^\/(?:api\/media\/[A-Za-z0-9._~-]+|media\/[^\s"'<>]+)$/;

export const isMediaReference = (value: string): boolean => {
  if (ROOT_MEDIA_PATH.test(value)) return true;
  if (!/^https:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.length > 0;
  } catch {
    return false;
  }
};

export const mediaReferenceSchema = (max = 500) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine(isMediaReference, "Use a root-relative media path or https:// URL");

export const safeMediaReference = (value: string | null | undefined): string | null =>
  value && isMediaReference(value) ? value : null;

export const emailReferenceSchema = (max = 200) =>
  z.email().max(max).nullable();
