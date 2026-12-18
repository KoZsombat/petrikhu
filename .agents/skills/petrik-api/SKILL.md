---
name: petrik-api
description: Change or review the petrikhu Hono API in apps/api. Use for routes, Zod schemas, permissions, sanitisation, uploads, workflow, migrations or OpenAPI.
---

# petrikhu API changes

`AGENTS.md` owns the hard rules (data scope, auth, workflow, deploy) and the gates; this skill
carries the execution sequence for `apps/api`.

Does not do: public page markup (`petrik-web-pages`), admin UI (`petrik-admin`).

## Inputs

- Endpoint/behavior change and the permission keys it touches.

## Steps

1. Read the affected routes in `apps/api/src/routes/*.ts`, schemas in `src/types/*Types.ts`, and the
   admin caller in `apps/admin/src/lib/api.ts`. Done when you can name the actor, required
   permission, input schema, table writes and response shape involved.
2. Add/update the Zod schema in `src/types/*Types.ts`; apply it with `validateJson` / `validateQuery`
   from `src/validation.ts`; guard handlers with `requirePermission` / `requireAuth` from
   `src/middleware/auth.ts`. Update schemas must use explicit optional fields with no `.default()`
   (Zod 4 `.partial()` injects defaults); create schemas keep defaults. `validateJson` requires
   `Content-Type: application/json` (415). Done when no handler reads unvalidated input or trusts
   client authority.
3. Enforce the boundaries in the branch you touch:
   - `canEdit`/`actionsFor` (`routes/posts.ts`): `(review && pending) || (update && own &&
     draft/revision)`; `draft → pending → published` or reject → `revision → pending`; `status`
     authoritative, `published` derived, `publishedAt` only at approval; transitions + audit log in
     one transaction with status/ownership in the `WHERE` predicate (409 on race); reject requires
     a note; approve requires `posts.publish`; delete logs before the FK nulls `postId`. Public list
     orders by `coalesce(publishedAt, createdAt) DESC`; `GET /api/posts/:slug` also resolves legacy
     percent-encoded emoji slugs.
   - `sanitizePostHtml` (`src/lib/sanitize.ts`) on every create/update of `contentHtml`.
   - `contentMatchesMime` (`src/lib/sniff.ts`) on uploads; allowed MIME list + 25 MB limit + early
     `Content-Length` check in `routes/media.ts`; own-property checks for MIME maps; media URLs
     root-relative `/api/media/{id}` (`lib/media-url.ts`). Protected documents return `file: null`
     publicly while admin mapper keeps the path.
   - Permissions: catalog keys stable in `src/permissions.ts`; effective = `ROLE_PERMISSIONS[role]`
     + valid direct `user_permissions`; `admin` gets all; any grant/role/revoke stays within actor's
     permissions (`exceedsActor`); nobody manages/deletes admins or higher-permission accounts unless
     admin; self role/permission changes blocked; seeded admin protected; DELETE with authored posts
     returns 409; user create dedupes permissions and cleans up on failure; PUT `{}` returns 400; no
     public sign-up.
   - CSRF/limits: non-safe `/api/admin/*` and `/api/me/*` mutations require `Origin` in
     `env.adminOrigins` (`ADMIN_ORIGIN`, never the public site origin); browser CORS and
     better-auth trusted origins use the same list; `/api/auth/*` 30/min, `/api/admin/*` 300/min;
     public reads/media unthrottled.
   Done when the changed path cannot bypass one of these controls (tests exist for sanitize, sniff,
   permissions, media-url, update schemas and JSON content type).
4. Mirror the change in `src/openapi.ts` with the same Zod schema (`src/zod-openapi.ts` must stay
   the first import; no metadata in handlers). Schema changes: edit `src/db/schema.ts` then
   `bun run db:generate`, commit SQL + meta snapshots; the Docker image runs migrations on boot.
   Seed must stay idempotent: content/legacy seeding runs once behind the `content_seed_state=done`
   marker in `site_settings`, missing seed files make zero network calls, existing content blocks
   re-inserts, and admin + default settings still run each boot.
   Done when `bun run --cwd apps/api typecheck` exits 0 and the migration is committed.
5. Exercise the changed path against a local/dummy setup and record the command/result. There is
   no integration test harness today; state that instead of claiming coverage. Done when every
   touched branch has evidence (success, validation failure, permission denial).

## Output

Files changed, permission/boundary decisions, commands run with exit codes, and any route path not
exercised.
