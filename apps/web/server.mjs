import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

export const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
  "permissions-policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "cross-origin-opener-policy": "same-origin",
  "strict-transport-security": "max-age=31536000",
};

export const STATIC_CACHE_CONTROL =
  "public, max-age=86400, stale-while-revalidate=604800";

const STATIC_CACHE_PREFIXES = ["/fonts/", "/img/", "/media/"];

export function staticCacheControl(pathname) {
  if (pathname === "/api" || pathname.startsWith("/api/")) return null;
  if (pathname.startsWith("/_astro/")) return null;
  if (!STATIC_CACHE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return null;
  return STATIC_CACHE_CONTROL;
}

export function requestHeaders(pathname) {
  const headers = { ...SECURITY_HEADERS };
  const cacheControl = staticCacheControl(pathname);
  if (cacheControl) headers["cache-control"] = cacheControl;
  return headers;
}

const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const HOST = process.env.HOST ?? "0.0.0.0";
  const PORT = Number(process.env.PORT ?? 4321);
  const { handler } = await import("./dist/server/entry.mjs");

  const server = createServer((request, response) => {
    const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    for (const [name, value] of Object.entries(requestHeaders(pathname))) {
      response.setHeader(name, value);
    }

    handler(request, response, () => {
      response.statusCode = 404;
      response.setHeader("content-type", "text/html; charset=utf-8");
      response.end(
        "<!doctype html><title>404</title><h1>Az oldal nem található</h1>",
      );
    });
  });

  server.listen(PORT, HOST, () => {
    console.log(`Web listening on http://${HOST}:${PORT}`);
  });

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      server.close(() => process.exit(0));
    });
  }
}
