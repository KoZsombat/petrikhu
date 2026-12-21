export const API_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-src 'self' https:; frame-ancestors 'none'";

export const SWAGGER_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; img-src 'self' data: https:; font-src 'self' https://cdn.jsdelivr.net; connect-src 'self'; frame-src 'self' https:; frame-ancestors 'none'";

export const cspForPath = (pathname: string): string =>
  pathname === "/docs" || pathname.startsWith("/docs/") ? SWAGGER_CSP : API_CSP;
