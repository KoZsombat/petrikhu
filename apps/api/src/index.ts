import "./zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";
import { cors } from "hono/cors";
import { Hono } from "hono";
import type { Context } from "hono";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import { getConnInfo } from "hono/bun";
import { rateLimiter } from "hono-rate-limiter";
import { auth } from "./auth";
import { env } from "./env";
import { isSignUpRequest } from "./lib/auth-paths";
import { dbErrorStatus } from "./lib/db-errors";
import { proxyClientKey } from "./lib/request-key";
import { cspForPath } from "./lib/security-headers";
import { requireAuth } from "./middleware/auth";
import { openApiDocument } from "./openapi";
import { registerDocumentRoutes } from "./routes/documents";
import { registerMediaRoutes } from "./routes/media";
import { registerPostCategoryRoutes } from "./routes/post-categories";
import { registerPostRoutes } from "./routes/posts";
import { registerSettingsRoutes } from "./routes/settings";
import { registerStatsRoutes } from "./routes/stats";
import { registerTeacherRoutes } from "./routes/teachers";
import { registerUserRoutes } from "./routes/users";
import { isJsonContentType, mediaType } from "./validation";

const app = new Hono();

app.onError((error, c) => {
  const status = dbErrorStatus(error);
  if (status === 409) return c.json({ error: "Conflict" }, 409);
  if (status === 400) return c.json({ error: "Invalid reference" }, 400);
  console.error(error);
  return c.json({ error: "Internal server error" }, 500);
});

app.use(logger());

app.use(
  "*",
  secureHeaders({
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: "cross-origin",
  }),
);

app.use("*", async (c, next) => {
  await next();
  c.res.headers.set("Content-Security-Policy", cspForPath(c.req.path));
});

app.use(
  "/*",
  cors({
    origin: env.adminOrigins,
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    exposeHeaders: ["RateLimit-Limit", "RateLimit-Remaining", "RateLimit-Reset"],
    maxAge: 86_400,
  }),
);

const SAFE_METHODS: Record<string, true> = {
  GET: true,
  HEAD: true,
  OPTIONS: true,
};

const requireApprovedOrigin = async (
  c: Context,
  next: () => Promise<void>,
) => {
  const origin = c.req.header("origin");
  if (origin && !env.adminOrigins.includes(origin)) {
    return c.json({ error: "Forbidden origin" }, 403);
  }
  if (!Object.hasOwn(SAFE_METHODS, c.req.method)) {
    if (!origin) {
      return c.json({ error: "Forbidden origin" }, 403);
    }
    const contentType = mediaType(c.req.header("content-type"));
    if (
      contentType &&
      contentType !== "multipart/form-data" &&
      !isJsonContentType(contentType)
    ) {
      return c.json(
        { error: "Content-Type must be application/json or multipart/form-data" },
        415,
      );
    }
  }
  await next();
};

app.use("/api/admin/*", requireApprovedOrigin);
app.use("/api/me/*", requireApprovedOrigin);

const clientKey = (c: Context) =>
  proxyClientKey(
    env.TRUST_PROXY,
    c.req.header("cf-connecting-ip"),
    getConnInfo(c).remote.address,
  );

const limiter = (limit: number, message: string) =>
  rateLimiter({
    windowMs: 60_000,
    limit,
    standardHeaders: "draft-6",
    keyGenerator: clientKey,
    message: { error: message },
  });

app.use("/api/admin/*", limiter(300, "Too many requests"));
app.use("/api/auth/*", limiter(30, "Too many authentication attempts"));

app.use("/api/auth/*", async (c, next) => {
  const method = c.req.method.toUpperCase();
  if (
    method !== "GET" &&
    method !== "HEAD" &&
    method !== "OPTIONS" &&
    isSignUpRequest(c.req.url)
  ) {
    return c.json({ error: "Registration is disabled" }, 403);
  }
  await next();
});

app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

registerPostRoutes(app);
registerPostCategoryRoutes(app);
registerTeacherRoutes(app);
registerDocumentRoutes(app);
registerMediaRoutes(app);
registerStatsRoutes(app);
registerSettingsRoutes(app);
registerUserRoutes(app);

app.get("/openapi.json", requireAuth, (c) => c.json(openApiDocument));

app.get("/docs", requireAuth, swaggerUI({ url: "/openapi.json" }));

app.get("/health", (c) => c.json({ ok: true }));

console.log(`API listening on http://localhost:${env.PORT}`);

export { app };
export default { port: env.PORT, fetch: app.fetch };
