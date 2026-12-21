import { defineMiddleware } from "astro:middleware";

const API_ORIGIN = (
  process.env.API_INTERNAL_URL ?? "http://localhost:3001"
).replace(/\/+$/, "");

const REQUEST_SKIP = new Set([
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
]);

const RESPONSE_SKIP = new Set([
  "connection",
  "content-length",
  "content-encoding",
  "transfer-encoding",
  "keep-alive",
  "upgrade",
  "te",
  "trailer",
]);

export const onRequest = defineMiddleware(async (context, next) => {
  if (!context.url.pathname.startsWith("/api/")) return next();

  const { request } = context;
  const headers = new Headers(request.headers);
  for (const name of REQUEST_SKIP) headers.delete(name);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  const upstream = await fetch(
    `${API_ORIGIN}${context.url.pathname}${context.url.search}`,
    {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      redirect: "manual",
      duplex: "half",
    } as RequestInit,
  );

  const responseHeaders = new Headers();
  for (const [name, value] of upstream.headers) {
    if (!RESPONSE_SKIP.has(name) && name !== "set-cookie") {
      responseHeaders.set(name, value);
    }
  }

  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append("set-cookie", cookie);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
});
