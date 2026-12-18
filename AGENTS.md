# AGENTS.md — working manual

Read this + matching `.agents/skills/<name>/SKILL.md` before editing. `README.md` = intern recipes;
`CREATE.md` = public-page contract; `docs/`, `todos.md` = facts/gaps; skills = on-demand workflows.
Never invent pages/deps/config; update the owning doc, never duplicate.

## Repo

Petrik Lajos school site: `apps/web` Astro 7 SSR/prerender + Tailwind v4; `apps/admin` React 19 +
Compiler + Vite + Router + Tailwind v4 + TipTap; `apps/api` Bun + Hono + Zod + Drizzle +
better-auth + OpenAPI; Postgres 17. DB content: **posts, teachers, documents, post categories,
media, site_settings**; all other public pages are static Astro. Paths: `apps/api/src/{env,index,auth,
permissions,validation,openapi}.ts`, `{routes,types,lib,middleware,db}`, `apps/api/drizzle/`,
`apps/admin/src/{pages,components,lib}/`, `apps/web/src/{pages,components,layouts,lib,styles}/`,
`tests/`, `apps/api/tests/`, `scripts/`, `docs/`, `.agents/skills/`, `.githooks/`.

## Commands

`bun run setup` (hooks+doctor) · `doctor` · `lint` · `test` (34) · `secret-scan` ·
`verify` (lint+test+secrets+typecheck+builds+feature-map) · `verify --docker` (+compose parse) ·
`smoke` (live GETs) · `dev:api|admin|web` · `db:generate|migrate|seed` · `docker compose up --build`;
prod `compose.prod.yaml` (`deploy.md`). After the last edit run `bun run verify --docker` (narrower
gate only for pure renames); report exact command, exit code, unverified items. Never skip/delete a
gate or test to pass.

## Gates

| Rule | Gate |
| --- | --- |
| **Code comments banned** in app code, tests, scripts, hooks + committed configs; shebangs, `.env*.example` templates and committed SQL migrations exempt | `bun run lint` `no-comments` |
| Public tokens/no raw hex; sections only `bg-petrikcream|bg-petrikbg`, no `py-*`; cards `rounded-xl border border-petrikline bg-petrikcard` | `lint` `web/*` |
| No `any`, import boundaries, no TODO/FIXME/HACK, Markdown allowlist (`README/AGENTS/CREATE/deploy/todos/THIRD_PARTY_NOTICES`, `docs/`, skills) | `lint` |
| Sanitizer, MIME sniff, permissions, relative media URLs, dates/YouTube, update schemas, JSON content-type | `bun test` |
| No tracked secrets/env values/keys/seed snapshots | `secret-scan` + pre-commit |
| Typecheck + builds + compose parse | `verify --docker`, CI |
| Feature-map paths/stale warnings | `docs/feature-map.md`, `check:features` |
| Server authority, workflow, CSRF, seed, a11y, deploy | skills + review |

## Hard rules

- **Data scope:** only the six tables above; no generic page builder/JSON block renderer. Reuse
  existing helpers/components (grep first).
- **Untrusted HTML:** every write of `contentHtml` calls `sanitizePostHtml`
  (`apps/api/src/lib/sanitize.ts`); public renders via `set:html`; admin plain `content` is escaped
  before TipTap (`PostsPage.tsx` `contentToHtml`); legacy seeded HTML stays until re-saved.
- **Workflow** (`routes/posts.ts`): `draft → pending → published`, reject → `revision → pending`;
  `canEdit` = own draft/revision + `posts.update` OR pending + `posts.review`. `status`
  authoritative, `published` derived, `publishedAt` only at approval; transitions +
  `post_audit_log` in one transaction with status/ownership predicates in `UPDATE`/delete `WHERE`
  (race → 409); reject needs note; approve needs `posts.publish`; submit locks for author; public
  order `coalesce(publishedAt, createdAt) DESC`.
- **Users** (`routes/users.ts`): roles `admin|editor|reviewer|author|inactive` + valid extra
  permissions; `admin` gets all. Grants/roles/removals within actor permissions (`exceedsActor`);
  nobody manages/deletes higher-permission or admin accounts unless admin; nobody edits own
  role/permissions; seeded admin protected; DELETE with authored posts → 409; creation dedupes
  permissions and cleans up on failure; `PUT {}` → 400; public sign-up blocked at HTTP layer.
- **HTTP/CSRF:** cookie `/api/admin/*` + `/api/me/*` mutations require `Origin` in
  `env.adminOrigins` (`ADMIN_ORIGIN`, admin origins only — never public site); better-auth
  `trustedOrigins` = `env.adminOrigins`; `validateJson` requires
  `application/json`/`application/*+json` (415), multipart only uploads.
- **Uploads:** `contentMatchesMime` + allowlist + 25 MB; early `Content-Length` 413; own-property
  MIME/container maps; URLs root-relative `/api/media/{id}`; `protected` documents: write with file
  → 400, public returns `file: null`, admin keeps it; updates reject `{}` and cannot change `id`;
  media delete does not check references yet.
- **Limits/proxy:** `/api/auth/*` 30/min, `/api/admin/*` 300/min; public reads/media unthrottled
  (`todos.md`). `TRUST_PROXY=true` only behind the edge that overwrites `cf-connecting-ip`/
  `x-forwarded-for`; `api`/`db` never published.
- **Auth/deploy:** better-auth `cookiePrefix: "petrik"`; prod refuses dev
  `BETTER_AUTH_SECRET`/`ADMIN_PASSWORD`; admin behind Cloudflare Access; admin nginx: security
  headers on frontend locations only (never duplicate API headers), one immutable `/assets/` cache,
  `client_max_body_size 26m` on `/api/`; `ADMIN_ORIGIN` reaches API via `compose.prod.yaml`;
  `SITE_ORIGIN`, `ADMIN_ORIGIN`, `PUBLIC_SITE_URL`, `BETTER_AUTH_URL` are real https origins.
  `.env` local, `.env.prod` prod; never commit.
- **Seed:** content/legacy runs once via `content_seed_state` (`in_progress` resumes empty tables
  after crash; `done` stops content/legacy). Missing seed files skip content+legacy with zero
  network calls; existing content (excluding media) skips inserts then backfills once; admin/default
  settings run each boot; `seedTeacherPhotos` returns before fetching when all teachers have photos;
  legacy categories emit all changes including empty and keep secondary categories that are primary
  elsewhere.
- **Frontend:** one `h1`, skip link + `main#main`, keyboard nav (`<details>/<summary>`), real
  links/buttons, alt text, reduced motion, EN defaults on `/en/*`; `petrikfaint` = `#5f675f`. Admin
  tokens in `styles.css`, classes in `ui.ts`, chrome strings in `i18n.tsx`, `Dialog` focus
  trap/restore, `MediaPickerDialog` keyboard + race guard, field errors `role="alert"` +
  aria-describedby.
- **Comments:** banned in app code, tests, scripts, hooks and committed configs; exempt:
  shebangs, `.env*.example` doc comments and committed SQL migrations (untouched). Explain via
  names, types, tests, skills, `CREATE.md`, `README.md`, `AGENTS.md`, `docs/`.
- **Docs:** update this file for commands/architecture/contracts; `CREATE.md` for page rules/
  components; `README.md` for steps; `deploy.md` for deploy; feature map for user-facing paths;
  `todos.md` when fixing/finding issues.

## Routing

| Task | Read first | Done when |
| --- | --- | --- |
| public page/component/style/chrome | `petrik-web-pages` + `CREATE.md` | lint+typecheck+build; desktop+390px driven |
| API route/schema/permission/upload/workflow/migration/OpenAPI | `petrik-api` | typecheck+tests+verify; branches exercised |
| admin page/form/dialog/i18n/media | `petrik-admin` | admin typecheck+build; flow driven; 403 respected |
| review diff/PR | `petrik-code-review` | each seam verdict+evidence; unverified listed |
| pre-deploy | `petrik-pre-prod-check` + `deploy.md` | `verify --docker` + live smoke/browser |
| launch/prove stack | `verify-petrikhu` + `docs/feature-map.md` | launch, doctor, drive feature, evidence, cleanup |

## Workflow

1. Read this + matching skill + target/callers until contracts/callers/gates are named.
2. Smallest complete root-cause change; no wrappers/placeholders/unrelated cleanup; ask before deps.
3. Update tests for changed pure logic (`tests/`, `apps/api/tests/`); prove they fail without fix.
4. Run `bun run verify --docker`; drive UI/API/SEO claims (`verify-petrikhu`, smoke, browser).
5. Update owning docs + feature map + `todos.md` in the same diff.

**Ask first:** auth/permission model changes, data deletion/cascades, migrations on existing data,
new dependencies, prod compose/env topology, deleting tests/rules, destructive commands,
`.env*` values.

## Mistakes

Writing `contentHtml` unsanitised · trusting upload `Content-Type` · checking permissions only in
UI · `.partial()` on Zod 4 update schemas (injects defaults; write explicit optional fields) ·
assuming seed runs each boot/empty tables · adding a second convention instead of reusing examples ·
adding a comment instead of naming/types/docs/tests · claiming done after typecheck only · leaving
docs/feature-map/todos stale.

## Gotchas

`todos.md` lists open issues (severity, file, fix, verification) — do not claim fixed; add a gate
with a fix and delete the row when verified. Add `ADMIN_ORIGIN` to `.env.example` docs (defaults
unset: `http://localhost:3002,http://localhost:5173`). `apps/web` pins TS 6 (`astro check` rejects
TS 7). `apps/api/seed` is gitignored; missing snapshot starts empty, admin still seeds; legacy
`/hirek/<old-slug>` links 404 until curated. Legacy emoji slugs may store literal `%f0...`
(`GET /api/posts/:slug` accepts decoded forms; canonical/sitemap use DB slug; seed should normalise).
Static page bodies are Hungarian except `TRANSLATIONS` in `apps/web/src/lib/i18n.ts`. `bun test`
covers pure libs/middleware only; routes/auth/DB need smoke/browser proof.
`docs/feature-map.md synced-at` warns on uncommitted mapped edits by design; set it after
committing. Live `smoke`, browser/Lighthouse and nginx syntax checks were not run locally.
