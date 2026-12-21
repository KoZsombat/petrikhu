import { defineMiddleware } from "astro:middleware";
import {
  isPublicApiRequest,
  MAX_PROXY_BODY_BYTES,
  PROXY_REQUEST_SKIP,
} from "./lib/api-proxy";

const API_ORIGIN = (
  process.env.API_INTERNAL_URL ?? "http://localhost:3001"
).replace(/\/+$/, "");

const RESPONSE_SKIP = [
  "connection",
  "content-length",
  "content-encoding",
  "transfer-encoding",
  "keep-alive",
  "upgrade",
  "te",
  "trailer",
];

export const onRequest = defineMiddleware(async (context, next) => {
  if (!context.url.pathname.startsWith("/api/")) return next();

  const { request } = context;
  if (!isPublicApiRequest(request.method, context.url.pathname)) {
    return new Response("Not found", { status: 404 });
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > MAX_PROXY_BODY_BYTES) {
    return new Response("Payload Too Large", { status: 413 });
  }

  const headers = new Headers(request.headers);
  for (const name of PROXY_REQUEST_SKIP) headers.delete(name);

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
    if (!RESPONSE_SKIP.includes(name) && name !== "set-cookie") {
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
