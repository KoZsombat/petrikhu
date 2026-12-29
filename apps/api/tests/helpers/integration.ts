import type { Hono } from "hono";

export const ADMIN_ORIGIN = "https://admin.test";

const SERVER_STUB: Record<string, unknown> = {
  requestIP: () => ({ address: "127.0.0.1", family: "IPv4", port: 41234 }),
};

export const apiRequest = (
  app: Hono,
  path: string,
  init?: RequestInit,
) => app.request(`${ADMIN_ORIGIN}${path}`, init, SERVER_STUB);

export const cookieHeader = (response: Response): string => {
  const cookies = response.headers.getSetCookie();
  return cookies
    .map((cookie) => cookie.split(";")[0] ?? "")
    .filter((cookie) => cookie.length > 0)
    .join("; ");
};

export const jsonHeaders = (cookie: string): Record<string, string> => ({
  cookie,
  origin: ADMIN_ORIGIN,
  "content-type": "application/json",
});

export const adminHeaders = (cookie: string): Record<string, string> => ({
  cookie,
  origin: ADMIN_ORIGIN,
});
