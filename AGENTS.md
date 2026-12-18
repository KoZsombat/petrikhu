# AGENTS.md — working manual for agents

Read this before changing anything. Human maintainers: [`README.md`](README.md) has the same rules
in intern-facing step-by-step form. Task skills live in `.agents/skills/<name>/SKILL.md`; read the
matching one before acting. Do not duplicate facts across docs — update the owning file.

## What this repo is

Petrik Lajos school site: `apps/web` (Astro 7 SSR + selective prerender, Tailwind v4),
`apps/admin` (React 19 + Compiler, Vite, React Router, Tailwind v4, TipTap), `apps/api` (Bun, Hono,
Zod, Drizzle, better-auth, OpenAPI), Postgres 17. Local stack: 4 containers; production
`compose.prod.yaml` adds cloudflared `tunnel`. Only **posts, teachers, documents, post categories,
media** and **site_settings** (public counters) come from the DB; every other public page is static
Astro content.

## File map

```
apps/api/src/env.ts,index.ts,auth.ts,permissions.ts,validation.ts,openapi.ts
apps/api/src/{routes,types,lib,middleware,db}/     API routes, Zod schemas, libs, auth, schema/seed
apps/api/drizzle/                                 committed migrations + latest meta snapshot (never edit old ones)
apps/api/tests/                                   API unit tests (schemas, middleware)
apps/admin/src/{pages,components,lib}/            admin pages, shared pieces, api/auth/ui/i18n/schemas
apps/web/src/{pages,components,layouts,lib,styles}/ public site
tests/                                            bun tests for pure libs (sanitize, sniff, perms, URLs, format)
scripts/                                          lint, verify, doctor, smoke, secret-scan, feature-map check
docs/feature-map.md, docs/mistakes.md             feature map, mistake→gate ledger
todos.md                                          remaining known issues (update when you fix one)
.agents/skills/<name>/SKILL.md                    repo skills
.githooks/                                        pre-commit, pre-push
```

## Commands and gates

```sh
bun run setup            # core.hooksPath=.githooks + doctor
bun run doctor           # read-only workplace health
bun run lint             # zero-dep repo lints (scripts/lint.ts)
bun test                 # unit tests (31 tests today)
bun run secret-scan      # tracked secrets / env / seed snapshots
bun run verify           # lint + tests + secret-scan + typecheck + build + feature-map
bun run verify --docker  # also validates docker-compose.yml + compose.prod.yaml
bun run smoke            # GET checks against running stack (WEB_URL, API_URL)
bun run dev:api / dev:admin / dev:web
bun run db:generate / db:migrate / db:seed
docker compose up --build; production: compose.prod.yaml (deploy.md)
```

Run `bun run verify` after your last edit before claiming done. Report exact command, exit code and
anything not verified. Never delete/skip a failing gate, test or lint rule to pass.

## Rules and the gates that enforce them

| Rule | Gate |
| --- | --- |
| public styling: `petrik*` tokens, no raw hex, only `bg-petrikcream`/`bg-petrikbg` on `<section>` (hero exempt), no `py-*` on sections, card contract `rounded-xl border border-petrikline bg-petrikcard` | `bun run lint` `web/*` |
| no `any`, import boundaries across apps/top folders, no TODO/FIXME, Markdown allowlist (`README/AGENTS/CREATE/deploy/todos/THIRD_PARTY_NOTICES`, `docs/`, `.agents/skills/*/SKILL.md`) | `bun run lint` |
| `contentHtml` sanitised, uploads sniffed, permission model, media URLs relative, Budapest dates/YouTube URLs, update schemas don't inject defaults, JSON content-type | `bun test` (`tests/`, `apps/api/tests/`) |
| no tracked secrets, `.env*` except `*.example`, private keys, seed snapshots | `bun run secret-scan` + `.githooks/pre-commit` |
| typecheck all 3 apps + production builds + compose files parse | `bun run verify --docker`, CI |
| features map to paths + drive/evidence steps; stale warnings after mapped files change | `docs/feature-map.md`, `bun run check:features` |
| server-side authority, workflow transactions, CSRF/origin, seed marker, seed idempotency, a11y, deploy invariants | `petrik-api`/`petrik-admin`/`petrik-web-pages`/`petrik-code-review` skills + review |

## Hard rules (must hold even if no gate catches them)

- **Read-only facts** are in code; do not invent pages/deps/config. Reuse existing helpers/components.
- **Data scope:** only the tables above are DB content. No generic page builder/JSON block renderer.
- **Untrusted HTML:** every create/update path writing `contentHtml` calls `sanitizePostHtml`
  (`apps/api/src/lib/sanitize.ts`). Public renders it via `set:html`; admin plain `content` is
  escaped before TipTap (`PostsPage.tsx` `contentToHtml`). Legacy seeded HTML predating sanitizer
  stays as-is until re-saved (see `todos.md`).
- **Workflow** (`apps/api/src/routes/posts.ts`): `draft → pending → published` or reject →
  `revision → pending`. `canEdit` = (own draft/revision with `posts.update`) OR (pending with
  `posts.review`). `status` authoritative; `published` derived; `publishedAt` only at approval;
  transitions + `post_audit_log` in one transaction with status/ownership predicates in the
  `UPDATE`/delete `WHERE` (concurrent requests get 409); reject requires a note; approve needs
  `posts.publish`; submit locks for the author. Public list ordered by
  `coalesce(publishedAt, createdAt) DESC`.
- **Auth/permissions:** accounts have role `admin|editor|reviewer|author|inactive` + direct extra
  permissions; effective = defaults + valid extras; `admin` gets all. Any grant/role/permission
  removal stays within actor's own permissions (`exceedsActor`); nobody manages/deletes an account
  with higher permissions or an admin unless admin; nobody edits own role/permissions; seeded admin
  protected; DELETE returns 409 if the user authored posts; user creation dedupes permissions and
  cleans up on failure; PUT `{}` returns 400. Public sign-up blocked at HTTP layer.
- **CSRF/HTTP:** cookie-authenticated `/api/admin/*` and `/api/me/*` mutations require `Origin`
  present in `env.adminOrigins` (`ADMIN_ORIGIN`, admin app origins only — never the public site
  origin); better-auth trusted origins are also `env.adminOrigins`; `validateJson` requires
  `application/json`/`application/*+json` (415), multipart only for uploads. Keep all of this.
- **Uploads/media:** `contentMatchesMime` signature check + allowed MIME list + 25 MB limit;
  reject early `Content-Length`; `MIME_TYPES`/container maps use own-property checks; media URLs
  root-relative `/api/media/{id}`; `protected` documents cannot have a file on write (400) and
  return `file: null` publicly (admin keeps file); document/category updates cannot change `id`
  and reject empty `{}` with 400; deleting media does not check references yet.
- **Rate limits:** `/api/auth/*` 30/min; `/api/admin/*` 300/min; public reads/media are not
  throttled (keep an eye on abuse/caching — see `todos.md`). `TRUST_PROXY=true` only when API is exclusively behind the trusted proxy and
  `cf-connecting-ip`/`x-forwarded-for` are set by that edge. `api`/`db` never published.
- **Auth/deploy:** better-auth `cookiePrefix: "petrik"` and `trustedOrigins: env.adminOrigins`;
  production refuses development `BETTER_AUTH_SECRET`/`ADMIN_PASSWORD`; admin hostname behind
  Cloudflare Access; admin nginx sets security headers (frontend locations only, never duplicates
  API headers), single immutable cache for `/assets/`, `client_max_body_size 26m` on `/api/`;
  `ADMIN_ORIGIN` must reach the API (`compose.prod.yaml` passes it) and `SITE_ORIGIN`,
  `ADMIN_ORIGIN`, `PUBLIC_SITE_URL`, `BETTER_AUTH_URL` are real https origins (browser CORS and
  better-auth trusted origins use `ADMIN_ORIGIN` only). Root `.env` for local dev, `.env.prod` for
  prod (`--env-file .env.prod` / Launchpad); never commit either.
- **Seed:** content/legacy seeding runs once, recorded by `content_seed_state` in `site_settings`
  (`in_progress` marks a first run so a crash resumes missing tables per empty-table check; `done`
  stops all content/legacy work). Missing seed files skip content+legacy seeding with zero network
  calls; existing content (not counting media) blocks re-inserts then backfills once and marks
  done; admin + default settings still run each boot; `seedTeacherPhotos` returns before fetching
  when no teacher lacks a photo; legacy categories emit changed rows (including empty) and do not
  drop secondary categories that are primary elsewhere.
- **Frontend:** `CREATE.md` owns page skeleton, tokens, component catalog, data API. Public pages:
  exactly one `h1`, skip link + `main#main`, keyboard-accessible nav (`<details>/<summary>`
  dropdown), real links/buttons, alt text, reduced-motion respected, English defaults on `/en/*`.
  Tokens: `petrikfaint` is `#5f675f` (contrast). Admin: tokens in `styles.css`, `ui.ts` class
  strings, all chrome strings in `i18n.tsx`, `Dialog` focus trap/restore, `MediaPickerDialog`
  keyboard reachability + request race guard, field errors `role="alert"` + aria-describedby.
- **Docs:** update this file when commands/architecture/contracts/hard rules change; update
  `CREATE.md` for public-page rules/components; `README.md` for maintainer steps; `deploy.md` for
  deploy changes; `docs/feature-map.md` when a user-facing feature/path/drive changes; `todos.md`
  when you fix or find an issue.

## Task routing (skills)

| Task | Read first | Done when |
| --- | --- | --- |
| public page/component/style/chrome | `petrik-web-pages` + `CREATE.md` | lint + typecheck + build pass; page driven desktop/390px |
| API route/schema/permission/upload/workflow/migration/OpenAPI | `petrik-api` | typecheck + tests + verify; changed branches exercised |
| admin page/component/form/dialog/i18n/media | `petrik-admin` | admin typecheck + build; flow exercised; server 403 respected |
| review a diff/PR | `petrik-code-review` | every changed seam has verdict + evidence; not-verified list |
| pre-deploy | `petrik-pre-prod-check` + `deploy.md` | `verify --docker` + live smoke/browser checks |
| launch/prove the real stack | `verify-petrikhu` + `docs/feature-map.md` | launch, doctor, drive mapped feature, evidence, cleanup |

## How to work (every task)

1. Read this file + matching skill + target files and their callers. Done when you can name every
   contract/caller/gate involved.
2. Make the smallest complete change. Fix the root cause where it lives; no wrappers, no placeholder
   code, no unrelated cleanup. New deps require asking. Done when no dead code or out-of-scope edits.
3. Add/update tests for changed pure logic (`tests/` or `apps/api/tests/`); prove the new test would
   fail if behavior regresses. Done when `bun test` covers the change.
4. Run `bun run verify` after the last edit. For HTTP/auth/UI claims, drive the app with
   `verify-petrikhu` (`bun run smoke` + browser/Lighthouse where possible) and capture evidence.
   Done with exit-0 outputs or an explicit statement of what was not verified.
5. Update docs/feature map/todos in the same diff. Done when docs match the changed facts.

**Stop and ask** before: auth/permission model changes, data deletion or cascades, DB migrations
on existing data, new dependencies, production compose/env topology, deleting tests/rules,
destructive commands, anything touching `.env*` values.

## Common mistakes and the right move

- Writing `contentHtml` without `sanitizePostHtml` → run it on every create/update.
- Adding defaults to update schemas via `.partial()` → Zod 4 injects defaults; write explicit
  optional fields.
- Checking permissions only in admin UI → enforce with `requirePermission`/ownership in API.
- Trusting `Content-Type` on uploads → sniff bytes (`contentMatchesMime`).
- Assuming seed runs every boot or re-seeds empty tables → marker gates content/legacy seeding.
- Hardcoding colors/fonts/widths/card classes → use `petrik*` tokens + `CREATE.md` components.
- Adding a route/component with a new convention instead of reusing existing one → grep existing
  examples first; if a second convention seems needed, ask.
- Committing after only typechecking → `bun run verify` + real flow proof.
- Leaving docs stale → update `AGENTS.md`/`README.md`/`CREATE.md`/`docs/feature-map.md`/`todos.md`.

## Known gaps / remaining work

`todos.md` lists the remaining audited issues (severity, file:line, fix, verification), including:
missing local/legacy document links, pagination/category SEO soft-404s, leftover medium a11y items,
admin i18n DOM-translation rework, URL-scheme validation, seed import sanitisation/MIME, OpenAPI
exposure topology check, live-stack smoke/Lighthouse proof, DB integration harness, mutation tests.
Do not claim these are fixed; pick one from `todos.md`, add a test/gate with the fix, and remove its
row when verified.

## Known facts / gotchas

1. Local `.env.example` should include `ADMIN_ORIGIN` in its documented env list (default works when
   unset: `http://localhost:3002,http://localhost:5173`).
2. `apps/web` pins TypeScript 6 because `astro check` does not support TS 7; do not bump alone.
3. `apps/api/seed` is gitignored; missing snapshot starts empty (admin still seeded). Legacy
   `/hirek/<old-slug>` links in static pages 404 until curated.
4. Some legacy emoji posts were stored with literal `%f0...` slugs; `GET /api/posts/:slug` accepts
   decoded forms, but canonical/sitemap still use DB slug and seed should be normalised (todos).
5. Static page bodies remain Hungarian except `TRANSLATIONS` pairs in `src/lib/i18n.ts`.
6. `bun test` covers pure libs/middleware only; routes/auth/DB flows have no integration harness
   yet — use `verify-petrikhu` + `bun run smoke`.
7. `docs/feature-map.md` `synced-at` shows stale warnings for uncommitted edits by design; update
   it after committing a feature change.
