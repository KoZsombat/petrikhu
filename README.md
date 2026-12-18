# Petrikhu maintainer handbook

For a new maintainer/intern and their AI agent. Read this and [`AGENTS.md`](AGENTS.md) before touching
code. `AGENTS.md` owns gates, hard rules and routing; `docs/mistakes.md` owns rule-to-gate replay
proofs; `scripts/lint.ts` owns machine lint rules; `.agents/skills/*/SKILL.md` are task workflows.

## What this is

Petrik Lajos technical school (Budapest) website: public site, content admin, JSON API, Postgres.
One Postgres, four local containers (production adds a cloudflared `tunnel`).

| App | Stack | What it does |
| --- | --- | --- |
| `apps/web` | Astro 7 SSR + selective prerender, Tailwind v4 | Public site: static content pages + DB news/teachers/documents |
| `apps/admin` | React 19 + Compiler, Vite, React Router, Tailwind v4, TipTap | Admin dashboard (content workflow, media, users, settings) |
| `apps/api` | Bun, Hono, Zod, Drizzle, better-auth, `zod-to-openapi` | JSON API, auth, permissions, OpenAPI/Swagger at `/docs` |
| `db` | Postgres 17 | Posts, teachers, documents, categories, media, settings, auth/users |

Only **posts, teachers, documents, post categories, media**, **site_settings** (public counters) come
from the DB; every other public page is static Astro. No generic page builder.

## First-time setup

Bun 1.4+, Node 22+, Docker (local stack).

```sh
bun install
cp .env.example .env     # local dev config; NEVER commit .env or print its values
bun run setup            # installs .githooks (pre-commit/pre-push) and runs doctor
docker compose up --build
```

URLs: web `http://localhost:3003`, admin `http://localhost:3002`, API `http://localhost:3001`
(`/health`, `/docs`, `/openapi.json`). Admin sign-in: `ADMIN_EMAIL`/`ADMIN_PASSWORD` from `.env`
(seeded admin has all permissions). Dev servers instead: `docker compose up -d db`,
`bun run db:migrate`, then `bun run dev:api` (:3001), `bun run dev:admin` (:5173), `bun run dev:web`
(:4321).

## The commands you must know

```sh
bun run doctor       # am I set up? read-only health checks
bun run lint         # repo rules: tokens, styling, imports, no any, allowlisted docs, no comments
bun test             # unit tests for risky pure logic
bun run verify       # ALL gates: lint + tests + secrets + typecheck + build + feature-map check
bun run verify --docker  # also validates local + production compose files
bun run smoke        # read-only GET checks against a running stack
bun run db:generate  # after editing apps/api/src/db/schema.ts: writes SQL migration
bun run db:migrate   # apply migrations
bun run setup        # install git hooks + doctor
```

`bun run verify --docker` must exit 0 before you say done (or narrowest gate for a pure rename).
Pre-commit: secret scan + lint + tests; pre-push: `bun run verify`. Gate contents, comment
exemptions and replay proofs: `AGENTS.md` Gates, `docs/mistakes.md`.

## Environment variables

Local dev: root `.env` (`.env.example`); prod: `.env.prod` (`.env.prod.example`) via `--env-file
.env.prod` or Launchpad (prod compose does **not** auto-read it). `dev:*` pass `--env-file=.env`;
admin Vite/Astro use `envDir: "../../"`. No per-app env files.

| Variable | Default | Used by |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://app:app@localhost:5432/app` | API / Drizzle |
| `BETTER_AUTH_SECRET` | — (required, ≥32 chars) | API auth signing |
| `BETTER_AUTH_URL` | `http://localhost:3001` | public API origin for auth |
| `PORT` | `3001` | API |
| `ADMIN_ORIGIN` | `http://localhost:3002,http://localhost:5173` | admin origin(s) allowed for credentialed browser CORS, admin/account mutations and better-auth trusted origins (prod `${ADMIN_ORIGIN:?}`); public site origin is not trusted for browser API calls |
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

Rate limits, admin-origin and JSON content-type rules: `AGENTS.md` Hard rules (HTTP/CSRF,
Limits/proxy).

## Common tasks, step by step

1. **Static page text/links/images:** `apps/web/src/pages/<slug>.astro` (EN `pages/en/`); keep
   `prerender = true`, no `src/lib/api`; `CREATE.md` components/tokens; `bun run verify` +
   desktop/390 px check. Menu `site.ts`; pairs `TRANSLATIONS` (`i18n.ts`).
2. **New public page:** `petrik-web-pages` skill + `CREATE.md`; `pages/<slug>.astro`, `MENUS` if
   navigable, EN copy + `TRANSLATIONS`; verify + browser.
3. **News post:** admin `:3002` **Hírek**, never the DB; workflow/audit/`published` per `AGENTS.md`
   Hard rules (Workflow); uploads 25 MB, admin nginx 26 MB multipart.
4. **Teachers/documents/media/categories:** admin **Tanárok**, **Dokumentumok**, **Hírek → + Új
   kategória**, media picker; rules `AGENTS.md` Hard rules (Uploads).
5. **API endpoint:** `petrik-api` skill: schema → handler → AGENTS server rules → mirror
   `apps/api/src/openapi.ts` (`src/zod-openapi.ts` first import). Run
   `bun run --cwd apps/api typecheck && bun run verify`, exercise curl/admin UI, pure-helper tests
   (`apps/api/tests/` or `tests/`). Keep Origin/JSON checks; add `ADMIN_ORIGIN` to env examples/compose
   with new origin vars.
6. **DB schema:** edit `apps/api/src/db/schema.ts`, `bun run db:generate`, commit SQL + meta snapshot
   in `apps/api/drizzle/`; container migrates on boot; never edit old migrations; seed rules
   `AGENTS.md` Hard rules (Seed).
7. **Env var:** update `apps/api/src/env.ts`, `.env.example`, `.env.prod.example`, dev/prod compose,
   env table above; rules `AGENTS.md` Hard rules (Auth/deploy).
8. **Roles/permissions:** `apps/api/src/permissions.ts`; keys stable (add, never reuse); rules
   `AGENTS.md` Hard rules (Users); update `apps/api/tests/permissions` (root
   `tests/permissions.test.ts`) and `AGENTS.md` if rules change.
9. **Deploy:** `deploy.md` + `petrik-pre-prod-check` gates (`verify --docker`, smoke, browser), then
   push deployed branch (Launchpad webhook); invariants `AGENTS.md` Hard rules (Auth/deploy).
10. **Failed check:** first failing line, fix root cause, rerun same command; never delete/skip a
    test/rule; wrong rule → change rule + docs same diff; doctor `git hooks` fails → `bun run setup`.

## Using an AI agent (copy this prompt)

One small task per branch/worktree:

```text
Read AGENTS.md, then the matching skill under .agents/skills/ for this task, then read the files
you will change and their callers. Only edit the files needed for this task. Do not read .env or
.env.prod values, do not add dependencies, do not commit unless asked. Make the smallest complete
change; add/update a unit test if pure logic changes; update docs/feature-map.md if a user-facing
feature changes. Run `bun run verify` (and the relevant skill checks) and report the exact commands,
exit codes and anything not verified. Stop and ask before touching auth, permissions, migrations,
data deletion, production compose or deleting tests.
```

For the human: exact paths + acceptance criteria; never paste secrets into chat; make the agent drive
the real app (`verify-petrikhu`) for UI/API claims; review the diff, not the summary.

## Must never happen

- Commit `.env`, `.env.prod`, `apps/api/seed/` or `petrik-seed.tgz`; paste env values into prompts,
  issues or logs; `docker compose down -v` on a cared-about DB; hand-edit committed migrations;
  force-push shared branches.
- Break `AGENTS.md` Hard rules: unsanitised `contentHtml`/DB HTML, trusted declared MIME, UI-only
  authorization, skipped permission/ownership/workflow, over-permission grants, self role/permission
  edits, published `api`/`db`, skipped origin/JSON checks, `TRUST_PROXY` without proxy, dev secrets
  in prod, prod env changes without compose/`env.ts`/docs, raw colours/new fonts outside `theme.css`,
  `rounded-lg` cards, `py-*` sections, second styling system, page builder, public sign-up.
- Add dependencies without asking; weaken lint/tests/secret scan/hooks; add code comments instead of
  names/types/tests/docs; delete `AGENTS.md` rules without a gate; leave stale docs; ship with
  `bun run verify` failing.

## Definition of done

- [ ] Change matches the request, no extra scope.
- [ ] `bun run verify --docker` exits 0 after the last edit (or failing step reported, not hidden).
- [ ] Changed pure logic has a test that fails if broken.
- [ ] User-facing flow driven per `verify-petrikhu` or browser; API/SEO via `bun run smoke` or curl.
- [ ] `AGENTS.md` (and `CREATE.md`/`README.md` if rules changed), `docs/feature-map.md`, `todos.md`
      match the change.
- [ ] No `.env*`, secrets, seed snapshots or build output in the diff.

## Where to look next

`AGENTS.md` (agent manual) · `CREATE.md` (page contract) · `deploy.md` (Launchpad runbook) ·
`docs/feature-map.md` (features→files→evidence) · `todos.md` (open issues) · `docs/mistakes.md`
(mistakes→gates) · `.agents/skills/*/SKILL.md` (task workflows).
