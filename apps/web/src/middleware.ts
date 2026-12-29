import type { APIContext, MiddlewareNext } from "astro";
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

export type ProxyFetch = (input: string, init?: RequestInit) => Promise<Response>;

export async function proxyPublicApi(
  request: Request,
  url: URL,
  apiOrigin = API_ORIGIN,
  fetchImpl: ProxyFetch = fetch,
): Promise<Response> {
  if (!isPublicApiRequest(request.method, url.pathname)) {
    return new Response("Not found", { status: 404 });
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > MAX_PROXY_BODY_BYTES) {
    return new Response("Payload Too Large", { status: 413 });
  }

  const headers = new Headers(request.headers);
  for (const name of PROXY_REQUEST_SKIP) headers.delete(name);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  let upstream: Response;
  try {
    upstream = await fetchImpl(`${apiOrigin}${url.pathname}${url.search}`, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      redirect: "manual",
      duplex: "half",
    } as RequestInit);
  } catch (error) {
    console.error("Web API proxy: upstream unavailable", error);
    return new Response(JSON.stringify({ error: "API unavailable" }), {
      status: 502,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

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
}

export const onRequest = async (
  context: APIContext,
  next: MiddlewareNext,
): Promise<Response> => {
  if (!context.url.pathname.startsWith("/api/")) return next();
  return proxyPublicApi(context.request, context.url);
};
