---
name: petrik-api
description: Change or review the petrikhu Hono API in apps/api. Use for routes, Zod schemas, permissions, sanitisation, uploads, workflow, migrations or OpenAPI.
---

# petrikhu API changes

`AGENTS.md` owns hard rules/gates; this skill is the execution sequence for `apps/api`. Not: public
markup (`petrik-web-pages`), admin UI (`petrik-admin`).

## Inputs

- Endpoint/behavior change and permission keys it touches.

## Steps

1. Read affected `apps/api/src/routes/*.ts`, `src/types/*Types.ts`, admin caller
   `apps/admin/src/lib/api.ts`. Done when you name actor, required permission, input schema, table
   writes and response shape.
2. Add/update Zod schema in `src/types/*Types.ts`; apply via `validateJson`/`validateQuery`
   (`src/validation.ts`), guard with `requirePermission`/`requireAuth` (`src/middleware/auth.ts`).
   Update schemas: explicit optional fields, no `.default()` (Zod 4 `.partial()` injects defaults);
   create keep defaults. Done when no handler reads unvalidated input or trusts client authority.
3. Enforce all `AGENTS.md` Hard rules in the branch touched. API-specific seams: `canEdit`/
   `actionsFor` + delete audit-before-FK-nulls (`routes/posts.ts`); `GET /api/posts/:slug` resolves
   legacy percent-encoded emoji slugs; upload MIME allowlist/own-property maps + `/api/media/{id}`
   (`routes/media.ts`, `lib/media-url.ts`); protected-document admin mapper keeps path; permission
   catalog keys stable (`permissions.ts`). Done when changed path cannot bypass a control (tests:
   sanitize, sniff, permissions, media-url, update schemas, JSON type).
4. Mirror in `src/openapi.ts` with the same schema (`src/zod-openapi.ts` first import; no handler
   metadata). Schema: `src/db/schema.ts` → `bun run db:generate`, commit SQL + meta snapshots; Docker
   migrates on boot. Done when `bun run --cwd apps/api typecheck` exits 0 and migration committed.
5. Exercise each changed path against local/dummy setup; record command/result. No integration
   harness — state so instead of claiming coverage. Done when every touched branch has evidence
   (success, validation failure, permission denial).

## Output

Files changed, permission/boundary decisions, commands with exit codes, route paths not exercised.
