export const MAX_MEDIA_BYTES = 25 * 1024 * 1024;
export const MEDIA_BODY_OVERHEAD_BYTES = 1024 * 1024;

const ALLOWED_MEDIA_TYPES: Record<string, true> = {
  "image/jpeg": true,
  "image/png": true,
  "image/webp": true,
  "image/avif": true,
  "image/gif": true,
  "image/bmp": true,
  "application/pdf": true,
  "application/msword": true,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": true,
  "application/vnd.ms-excel": true,
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": true,
  "application/vnd.ms-powerpoint": true,
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": true,
  "text/plain": true,
  "text/csv": true,
  "application/zip": true,
};

const INLINE_IMAGE_TYPES: Record<string, true> = {
  "image/jpeg": true,
  "image/png": true,
  "image/webp": true,
  "image/avif": true,
  "image/gif": true,
  "image/bmp": true,
};

export const isAllowedMediaType = (mime: string): boolean =>
  typeof mime === "string" && Object.hasOwn(ALLOWED_MEDIA_TYPES, mime);

export const isInlineMediaType = (mime: string): boolean =>
  typeof mime === "string" && Object.hasOwn(INLINE_IMAGE_TYPES, mime);

export const contentDisposition = (name: string, mime: string): string => {
  const type = isInlineMediaType(mime) ? "inline" : "attachment";
  const fallback = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_") || "file";
  const encoded = encodeURIComponent(name || "file");
  return `${type}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
};
