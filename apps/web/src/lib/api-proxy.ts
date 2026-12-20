export const MAX_PROXY_BODY_BYTES = 26 * 1024 * 1024;

const PUBLIC_API_PATTERNS = [
  /^\/api\/posts(?:\/[^/]+)?$/,
  /^\/api\/post-categories$/,
  /^\/api\/teachers$/,
  /^\/api\/documents$/,
  /^\/api\/stats$/,
  /^\/api\/media\/[^/]+$/,
];

export const isPublicApiRequest = (method: string, pathname: string): boolean =>
  (method === "GET" || method === "HEAD") &&
  PUBLIC_API_PATTERNS.some((pattern) => pattern.test(pathname));

export const PROXY_REQUEST_SKIP = [
  "host",
  "connection",
  "content-length",
  "accept-encoding",
  "transfer-encoding",
  "keep-alive",
  "upgrade",
  "te",
  "trailer",
  "proxy-authorization",
  "proxy-authenticate",
  "cf-connecting-ip",
  "x-forwarded-for",
  "x-forwarded-proto",
  "x-real-ip",
];
