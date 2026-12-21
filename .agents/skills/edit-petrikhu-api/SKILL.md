---
name: edit-petrikhu-api
description: Change or review the petrikhu Hono API in apps/api. Use for routes, Zod schemas, permissions, sanitisation, uploads, workflow, migrations or OpenAPI.
---

# Editing the petrikhu API

`AGENTS.md` owns hard rules/gates/workspace boundaries; this skill is the execution sequence for
`apps/api` + shared contracts. Not: public markup (`create-petrikhu-web-page`), admin UI
(`edit-petrikhu-admin`). No code comments.

## Inputs

- Endpoint/behavior change and permission keys it touches.

## Steps

1. Read affected `apps/api/src/routes/*.ts`, shared schemas `packages/contracts/src/*Types.ts` /
   `permissions.ts` / `responses.ts`, admin caller `apps/admin/src/lib/api.ts`. Done when you name
   actor, required permission, input schema, table writes and response shape.
2. Add/update canonical Zod schema in `packages/contracts/src/*Types.ts` (export from `src/index.ts`);
   do not duplicate it in `apps/api`. Apply via `validateJson`/`validateQuery`
   (`apps/api/src/validation.ts`), guard with `requirePermission`/`requireAuth`
   (`apps/api/src/middleware/auth.ts`); roles/permissions in `packages/contracts/src/permissions.ts`
   (keys stable — add, never reuse). Update schemas: explicit optional fields, no `.default()` (Zod 4
   `.partial()` injects defaults); create keep defaults. Add/update tests in
   `packages/contracts/tests/` and `apps/api/tests/`. Done when no handler reads unvalidated input or
   trusts client authority.
3. Enforce all `AGENTS.md` Hard rules in the branch touched (Workspace + all API seams). API-specific
   seams: `canEdit`/`actionsFor` + delete audit-before-FK-nulls (`routes/posts.ts`); `GET
   /api/posts/:slug` resolves legacy percent-encoded emoji slugs; upload MIME allowlist/own-property
   maps + `/api/media/{id}` (`routes/media.ts`, `lib/media-url.ts`); protected-document admin mapper
   keeps path; permission catalog keys stable (`packages/contracts/src/permissions.ts`). Done when
   changed path cannot bypass a control (tests: sanitize, sniff, permissions, media-url, update
   schemas, JSON type, env/http helpers).
4. Mirror in `apps/api/src/openapi.ts` with the same `@petrikhu/contracts` schema
   (`src/zod-openapi.ts` first import in `index.ts` and `openapi.ts`, extending `@petrikhu/contracts/zod`;
   no handler metadata). Schema: `apps/api/src/db/schema.ts` →
   `bun run db:generate`, commit SQL + meta snapshots in `apps/api/drizzle/`; Docker migrates on boot.
   Done when `bun run --cwd packages/contracts test` and `bun run --cwd apps/api typecheck` exit 0 and
   migration committed.
5. Run workspace gates: `bun run --cwd apps/api lint`, `bun run --cwd apps/api test`,
   `bun run --cwd apps/api typecheck` (plus contracts tests when shared schemas changed); exercise
   each changed path against local/dummy setup; record command/result. No DB integration harness —
   state so instead of claiming coverage. Done when every touched branch has evidence (success,
   validation failure, permission denial). Before finishing, `bun run verify --docker` exits 0.

## Output

Files changed, permission/boundary decisions, commands with exit codes, route paths not exercised.
