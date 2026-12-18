# Petrikhu maintainer handbook

This file is for a new maintainer (or intern) and their AI agent. It tells you what this project is,
how to run it, how to make every common change, what the repo enforces automatically, and what
must never happen. Read this and [`AGENTS.md`](AGENTS.md) before touching code. When a task fits a
repo skill, use the matching skill under `.agents/skills/`.

## What this is

The website for Petrik Lajos technical school (Budapest): a public site, a content admin and a
JSON API backed by Postgres. One Postgres, four local containers (production adds a cloudflared
`tunnel`).

| App | Stack | What it does |
| --- | --- | --- |
| `apps/web` | Astro 7 SSR + selective prerender, Tailwind v4 | Public site: static content pages + DB news/teachers/documents |
| `apps/admin` | React 19 + Compiler, Vite, React Router, Tailwind v4, TipTap | Admin dashboard (content workflow, media, users, settings) |
| `apps/api` | Bun, Hono, Zod, Drizzle, better-auth, `zod-to-openapi` | JSON API, auth, permissions, OpenAPI/Swagger at `/docs` |
| `db` | Postgres 17 | Posts, teachers, documents, categories, media, settings, auth/users |

Only these come from the database: **posts, teachers, documents, post categories, media** and
**site_settings** (public counters). Every other public page is static Astro content checked into
this repo. Do not add a generic page builder.

## First-time setup

Requirements: Bun 1.4+, Node 22+, Docker (for the local stack).

```sh
bun install
cp .env.example .env     # local dev config; NEVER commit .env or print its values
bun run setup            # installs .githooks (pre-commit/pre-push) and runs doctor
docker compose up --build
```

Local URLs: web `http://localhost:3003`, admin `http://localhost:3002`, API
`http://localhost:3001` (`/health`, `/docs`, `/openapi.json`). Sign in to admin with the
`ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env` (the seeded admin has all permissions).

If you prefer dev servers: `docker compose up -d db`, `bun run db:migrate`, then in separate
terminals `bun run dev:api` (:3001), `bun run dev:admin` (:5173), `bun run dev:web` (:4321).

## The commands you must know

```sh
bun run doctor       # am I set up? read-only health checks
bun run lint         # repo rules: tokens, styling, imports, no any, docs allowlist
bun test             # unit tests for risky pure logic
bun run verify       # ALL gates: lint + tests + secrets + typecheck + build + feature-map check
bun run verify --docker  # also validates local + production compose files
bun run smoke        # read-only GET checks against a running stack
bun run db:generate  # after editing apps/api/src/db/schema.ts: writes SQL migration
bun run db:migrate   # apply migrations
bun run setup        # install git hooks + doctor
```

`bun run verify --docker` must exit 0 before you say a change is done (or the narrowest gate for a
pure rename). The pre-commit hook runs secret scan
+ lint + tests; the pre-push hook runs `bun run verify`.

## What the repo enforces for you (and what it won't)

| Rule | Enforced by |
| --- | --- |
| Public-site tokens only (no raw hex), two section backgrounds, no `py-*` on `<section>`, card contract | `bun run lint` (`scripts/lint.ts`) |
| No `any`, no imports across app/folder boundaries, no TODO/FIXME, only allowlisted Markdown docs | `bun run lint` |
| **No code comments** in app code, tests, scripts, hooks or committed configs (`.env*.example` templates, SQL migration directives/rationale and shebangs exempt) — explain intent in names, types, tests or the owning doc/skill | `bun run lint` (`no-comments`) |
| HTML sanitisation, upload MIME sniffing, permission model, media URL normalisation, dates/YouTube URLs | `bun test` (`tests/`, `apps/api/tests/`) |
| No tracked secrets, `.env*` (except `*.example`) or seed snapshots | `bun run secret-scan` + pre-commit hook |
| Typecheck, production builds, compose validity | `bun run verify --docker`, CI |
| Features map exists with a valid marker; stale mapped files are warnings | `docs/feature-map.md`, `bun run check:features` |
| Server-side authorities, workflows, CSRF/origins, seed idempotency, accessibility, deployment config | reviewer + skills + `AGENTS.md` rules (judgment; check the diff yourself) |

## Environment variables

Local dev uses one root `.env` (template: `.env.example`); production uses `.env.prod`
(template: `.env.prod.example`) passed explicitly with `--env-file .env.prod` or filled in the
Launchpad panel (production compose does **not** auto-read `.env.prod`). `dev:*` scripts pass
`--env-file=.env`; admin Vite and Astro set `envDir: "../../"`. Do not add per-app env files.

| Variable | Default | Used by |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://app:app@localhost:5432/app` | API / Drizzle |
| `BETTER_AUTH_SECRET` | — (required, ≥32 chars) | API auth signing |
| `BETTER_AUTH_URL` | `http://localhost:3001` | public API origin for auth |
| `PORT` | `3001` | API |
| `ADMIN_ORIGIN` | `http://localhost:3002,http://localhost:5173` | admin app origin(s) allowed for credentialed browser CORS, admin/account mutations and better-auth trusted origins (prod `${ADMIN_ORIGIN:?}`); public site origin is not trusted for browser API calls |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@petrik.hu` / dev password | seeded admin (prod refuses dev defaults) |
| `ADMIN_RESET_PASSWORD` | `false` | reset seeded admin password on next boot (use once) |
| `TRUST_PROXY` | `false` | trust `cf-connecting-ip`/`x-forwarded-for` for admin/auth rate-limit buckets (only behind a proxy that overwrites those headers) |
| `SEED_DIR` | `apps/api/seed` | optional legacy content seed folder |
| `LEGACY_MEDIA_BASE_URL` | `https://petrik.hu` | one-time legacy media/seed backfill |
| `FILC_API_URL` | `https://filc.petrik.hu/api` | room counts in `/api/stats` |
| `VITE_API_URL` | `http://localhost:3001` | admin browser → API base |
| `PUBLIC_SITE_URL` | `http://localhost:4321` | canonical/OG/sitemap/RSS origins + workflow email links (Docker: `http://localhost:3003`) |
| `API_INTERNAL_URL` | `http://localhost:3001` | Astro server-side API reads (Docker: `http://api:3001`) |
| `RESEND_API_KEY` / `MAIL_FROM` | — (optional) | workflow email via Resend (logged/skipped when unset) |
| `SITE_ORIGIN` / `ADMIN_ORIGIN` / `POSTGRES_*` / `CLOUDFLARE_TUNNEL_TOKEN` | prod compose only | see `deploy.md` |

Rate limits: `/api/auth/*` 30/min, `/api/admin/*` 300/min; public reads/media are not throttled.
Admin/account mutations under `/api/admin/*` require a browser `Origin` in `ADMIN_ORIGIN` (not the
public site) and JSON bodies require `Content-Type: application/json` (multipart uploads are the
one exception).

## Common tasks, step by step

### 1. Fix text, links or images on an existing static public page

Files: `apps/web/src/pages/<slug>.astro` (and `apps/web/src/pages/en/` for English copies). Look
for `export const prerender = true`; static pages must not import `src/lib/api`.
Read `CREATE.md` for the component catalog and tokens. Use `petrik*` Tailwind classes only. After
editing: `bun run verify` and open the page (desktop + 390 px) to check one `h1`, heading order and
focus. Register menu changes in `apps/web/src/lib/site.ts`; translated slug pairs go in
`TRANSLATIONS` in `apps/web/src/lib/i18n.ts`.

### 2. Add a new public page

Read `.agents/skills/petrik-web-pages/SKILL.md` and `CREATE.md`. Create
`apps/web/src/pages/<slug>.astro` with `export const prerender = true`, `Layout`, `PageHero` and
sections built from existing components. Add it to `MENUS` in `site.ts` if it belongs in the menu.
For English, create `apps/web/src/pages/en/<slug>.astro` and add the pair to `TRANSLATIONS`.
Run `bun run verify` and check the built page in a browser.

### 3. Publish or edit a news post

Use the admin UI at `http://localhost:3002` (**Hírek**). Do not edit the database directly.
Workflow: author creates a draft → submits (`pending`, locked for the author) → reviewer approves
(publishes, needs `posts.publish`) or rejects with a required note (`revision` → author fixes and
resubmits). Every transition is written to `post_audit_log` in the same transaction. `published`
is derived server-side; never send it. Plain text is stored in `content`; HTML in `contentHtml`
goes through `sanitizePostHtml` on every write. Images/documents go through the media picker
(upload limit 25 MB, admin nginx allows 26 MB multipart).

### 4. Change teachers, documents, media or categories

Use the admin UI (**Tanárok**, **Dokumentumok**, **Hírek → + Új kategória**, media picker). A
document marked `protected` keeps its file hidden from the public `/api/documents` response.
Deleting media does not yet check references — check before deleting. Uploads are checked by
content signature against the declared MIME type.

### 5. Add or change an API endpoint

Read `.agents/skills/petrik-api/SKILL.md`. Order of work:
1. Zod schema in `apps/api/src/types/<domain>Types.ts` (create schemas may keep defaults; update
   schemas use explicit optional fields and **never** `.partial()` over defaulted fields).
2. Handler in `apps/api/src/routes/<domain>.ts` with `validateJson`/`validateQuery` and
   `requirePermission` (or `requireAuth`). Never trust the admin UI for authorization.
3. Enforce server rules: `canEdit`/ownership, workflow transitions with audit rows,
   `sanitizePostHtml` for `contentHtml`, `contentMatchesMime` for uploads, `/api/media/{id}` URLs.
4. Mirror it in `apps/api/src/openapi.ts` using the same schema. Keep `src/zod-openapi.ts` as the
   first import in `openapi.ts`.
5. Run `bun run --cwd apps/api typecheck && bun run verify`. Exercise the route with curl or the
   admin UI; add a test for pure helper logic under `apps/api/tests/` or `tests/`.
Admin/account mutations under `/api/admin/*` require a browser `Origin` in `ADMIN_ORIGIN` (the admin
app origin, not the public site) and JSON bodies require `Content-Type: application/json` (multipart
uploads are the one exception); keep both when adding routes. Add `ADMIN_ORIGIN` to the env
examples/compose alongside any new origin variable.

### 6. Change the database schema

Edit `apps/api/src/db/schema.ts`, then `bun run db:generate`. Commit the new SQL **and** the meta
snapshot under `apps/api/drizzle/`. The API container applies migrations on boot. Never edit old
migrations by hand. Seed runs once: a `content_seed_state=done` marker in `site_settings` stops
content/legacy backfills on later boots (admin account and default settings still run).

### 7. Add or rename an environment variable

Update `apps/api/src/env.ts` (Zod validation), the root `.env.example`/`.env.prod.example`, the dev
and prod compose files, and the env table above. Local dev uses one root `.env`; production uses
`.env.prod` passed with `--env-file` or Launchpad variables (`compose.prod.yaml` does not auto-read
it). Production refuses development `BETTER_AUTH_SECRET`/`ADMIN_PASSWORD`. Required prod vars are
`${VAR:?}` in compose; `ADMIN_ORIGIN` must be passed to the API.

### 8. Change roles or permissions

Catalog and role defaults live in `apps/api/src/permissions.ts`. Permission keys are stable API
surface: add keys, never reuse old ones. Effective permissions = role defaults + direct
`user_permissions` rows; `admin` gets all. Nobody may change their own role/permissions; grants
must stay inside the actor's own permissions (`exceedsActor`); nobody may manage/delete an account
with higher permissions or an admin unless they are admin; the seeded admin is protected. Admin UI
hides buttons per permission, but the API is the authority. Update tests in
`apps/api/tests/permissions` (root `tests/permissions.test.ts`) and `AGENTS.md` if rules change.

### 9. Before deploying

Read `deploy.md` and run `.agents/skills/petrik-pre-prod-check/SKILL.md` gates:
`bun run verify --docker`, a local stack with `bun run smoke` and browser checks, then push to the
deployed branch (Launchpad webhook). Production invariants: only `web` and `admin` published; `api`
and `db` internal; admin hostname behind Cloudflare Access; `SITE_ORIGIN`, `ADMIN_ORIGIN`,
`PUBLIC_SITE_URL`, `BETTER_AUTH_URL` are real https origins (browser CORS and better-auth trusted
origins use `ADMIN_ORIGIN` only); `TRUST_PROXY=true` only behind the proxy; unique admin password;
`ADMIN_RESET_PASSWORD` false.

### 10. When a check fails

Read the first failing line, fix the root cause, rerun the same command. Do not delete/skip a test
or lint rule to pass; if a rule is wrong, change the rule + docs in the same diff and explain why.
If `git hooks` check fails in `bun run doctor`, run `bun run setup`.

## Using an AI agent (copy this prompt)

Give the agent one small task per branch/worktree and this prompt:

```text
Read AGENTS.md, then the matching skill under .agents/skills/ for this task, then read the files
you will change and their callers. Only edit the files needed for this task. Do not read .env or
.env.prod values, do not add dependencies, do not commit unless asked. Make the smallest complete
change; add/update a unit test if pure logic changes; update docs/feature-map.md if a user-facing
feature changes. Run `bun run verify` (and the relevant skill checks) and report the exact commands,
exit codes and anything not verified. Stop and ask before touching auth, permissions, migrations,
data deletion, production compose or deleting tests.
```

Rules for the human: give exact paths and acceptance criteria; never paste secrets into chat; make
the agent drive the real app with the `verify-petrikhu` skill for UI/API claims; review the diff,
not just the agent's summary.

## Must never happen

- Commit `.env`, `.env.prod`, `apps/api/seed/` or `petrik-seed.tgz`. Never paste env values into
  prompts, issues or logs.
- Write `contentHtml` without `sanitizePostHtml`; trust a file's declared MIME type without
  `contentMatchesMime`; render DB HTML anywhere without sanitisation.
- Authorize in the admin UI only; skip `requirePermission`/ownership/workflow checks in the API; let
  someone grant/remove permissions they do not hold; edit their own role/permissions.
- Publish `api` or `db` ports, skip the origin/JSON checks on admin mutations, or enable
  `TRUST_PROXY` without a trusted proxy in front.
- Change production env without updating compose, env.ts and docs; use dev secrets/passwords in prod.
- Add raw colours/new fonts outside `theme.css`, `rounded-lg` card panels, `py-*` on sections, a
  second styling system or a page builder. Re-introduce public sign-up.
- Add dependencies without asking; disable/weaken lint, tests, secret scan or hooks to pass.
- Run `docker compose down -v` against a database you care about; edit committed migrations by hand;
  force-push shared branches.
- Add code comments instead of fixing names/types/tests or updating the owning doc/skill.
- Delete `AGENTS.md` rules without replacing them with a gate; leave stale docs after changing
  behavior. Ship with `bun run verify` failing.

## Definition of done

- [ ] Change matches the user request with no extra scope.
- [ ] `bun run verify --docker` exits 0 after the last edit (or the failing step is reported, not hidden).
- [ ] Changed pure logic has a test that would fail if broken.
- [ ] User-facing flow driven per `verify-petrikhu` skill or checked in browser; API/SEO changes
      checked with `bun run smoke` or curl.
- [ ] `AGENTS.md` (and `CREATE.md`/`README.md` if rules changed), `docs/feature-map.md` and
      `todos.md` match the change.
- [ ] No `.env*`, secrets, seed snapshots or build output in the diff.

## Where to look next

- [`AGENTS.md`](AGENTS.md) — agent manual: rules, gates, task routing, hard rules, stop conditions.
- [`CREATE.md`](CREATE.md) — public site page skeleton, tokens, component catalog, data API.
- [`deploy.md`](deploy.md) — Launchpad production runbook, tunnel, redeploy, troubleshooting.
- [`docs/feature-map.md`](docs/feature-map.md) — user features → files → drive/evidence steps.
- [`todos.md`](todos.md) — remaining known issues with file references and acceptance checks.
- [`docs/mistakes.md`](docs/mistakes.md) — repeated mistakes and the gate added for each.
- `.agents/skills/*/SKILL.md` — task skills: web pages, API, admin, code review, pre-prod check,
  verification.
