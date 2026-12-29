# Petrikhu handbook for interns and maintainers

Read this + [`AGENTS.md`](AGENTS.md). AGENTS owns rules/gates/routing; `docs/mistakes.md` replay
proofs; `scripts/lint.ts` machine rules; `.agents/skills/*/SKILL.md` workflows. `todos.md` is a local
gitignored issue ledger (not committed).

## What this is

Petrik Lajos technical school (Budapest) site: public site, admin, JSON API, Postgres 17. One
Postgres + four local containers (`db`, `api`, `admin`, `web`); prod adds cloudflared `tunnel`. Only
**posts, teachers, documents, post categories, media, site_settings** (public counters) come from DB;
other public pages are static Astro; no page builder. Bun workspaces (`apps/*`, `packages/*`) +
Turbo (`turbo.json`); apps never import apps; shared code in `packages/`; tests in `apps/*/tests` or
`packages/*/tests`.

| Workspace | Stack + purpose + what you change |
| --- | --- |
| `apps/web` | Astro 7 SSR + selective prerender, Tailwind v4. Public site: static content + DB news/teachers/documents; pages, components, layouts, styles |
| `apps/admin` | React 19 + Compiler, Vite, Router, Tailwind v4, TipTap. Admin SPA: workflow, media, users, settings; pages/components, API client, i18n |
| `apps/api` | Bun, Hono, Zod, Drizzle, better-auth, `zod-to-openapi`. API/auth/permissions/OpenAPI `/docs`; routes, middleware, lib, DB, seed |
| `packages/contracts` | `@petrikhu/contracts`: canonical shared schemas, types, permissions/roles, responses, constants |
| `packages/ui` | `@petrikhu/ui`: shared React primitives + `theme.css` tokens/fonts for admin TSX + Astro web |
| `packages/tsconfig` | `@petrikhu/tsconfig`: `base.json`/`react.json` TS bases |
| `packages/assets` | `@petrikhu/assets`: shared fonts, favicons, logos, teacher placeholder; syncs to app `public/` |

## First-time setup

Bun 1.4+, Node 22+, Docker (local stack).

```sh
bun install
bun run setup        # .githooks + doctor
cp .env.example .env # local config; NEVER commit .env or print values
bun run compose up -d db
bun run db:migrate
bun run dev          # Turbo: API :3001, admin :5173, web :4321
```

Full Docker dev stack: `bun run compose up --build -d` (`compose.dev.yaml`): web `:3003`, admin `:3002`,
API `:3001` (`/health`, `/docs`, `/openapi.json`). Dev: web `:4321`, admin `:5173`, API `:3001`. Sign in
with `ADMIN_EMAIL`/`ADMIN_PASSWORD`; seeded admin has all permissions. Single servers: `dev:api`,
`dev:admin`, `dev:web`. Hooks: pre-commit secret scan + lint + tests; pre-push verify; `setup` sets
`core.hooksPath=.githooks`. No per-app env files.

## The commands you must know

Root; per-workspace: `bun run --cwd <apps|packages>/<name> <script>`.

| Command | Does |
| --- | --- |
| `bun run setup` | Install hooks + doctor |
| `bun run dev` | Turbo dev: api `:3001`, admin `:5173`, web `:4321` |
| `dev:api` / `dev:admin` / `dev:web` | One app with root `.env` |
| `bun run build` | Turbo app builds (sync shared assets first) |
| `bun run typecheck` | Turbo typecheck (workspaces defining it) |
| `bun run test` | Turbo tests (`bun test` per workspace) |
| `bun run lint` | Turbo lint across 7 workspaces (`scripts/lint.ts`) |
| `bun run verify` | All gates: lint + tests + secret-scan + typecheck + build + feature-map |
| `bun run verify --docker` | Also validates dev `compose.dev.yaml` + prod `compose.yaml` with placeholder env |
| `./verify.sh` | Root gate: runs `bun run verify --docker` and forwards extra args (used by hooks, doctor and CI) |
| `bun run doctor` | Read-only setup health checks |
| `bun run secret-scan` | No tracked secrets/env files/keys/seed snapshots |
| `bun run smoke` | Read-only GET checks (`WEB_URL` `:3003`, `API_URL` `:3001`, admin derived) |
| `bun run check:features` | Feature map exists/marker/paths; stale warns (`STRICT=1` fails) |
| `bun run db:generate` | After editing `apps/api/src/db/schema.ts`: writes migration |
| `bun run db:migrate` / `bun run db:seed` | Apply migrations / seed (root `.env`) |
| `bun run backup` | `pg_dump -Fc` from the selected compose `db` (`APP_ENV=prod` for prod) into gitignored `backups/petrik-<timestamp>.dump`; see [`docs/operations.md`](docs/operations.md) |
| `bun run compose up`/`down`/`logs` | Wrapper: reads `APP_ENV` from env/`.env` (default `dev`) and runs `docker compose -f compose.dev.yaml` (dev) or `-f compose.yaml` (prod) ... (`config`/`build`/`ps` too; `down -v`/`--volumes` is rejected with `APP_ENV=prod`; in dev it destroys `pgdata-dev`) |
| `bun run ci` | Alias for `bun run verify` |
| `bun run --cwd apps/api test` | Package script without Turbo (e.g. `packages/assets sync`) |

Apps: `dev`/`build`/`preview`/`typecheck`/`test`/`lint` (API `start`/`db:*`; web `start`).
`contracts`/`ui`/`assets`: `typecheck`/`test`/`lint` (`assets` `sync`); `tsconfig`: `test`/`lint`.
`bun run verify --docker` must exit 0 before done (narrower gate only pure rename). Gates:
`AGENTS.md`; proofs: `docs/mistakes.md`.

## Environment variables

One root `.env` (template `.env.example`) for dev and prod; set `APP_ENV=dev|prod` (default `dev`) to
pick `compose.dev.yaml` (local dev) or `compose.yaml` (Launchpad prod). Root `dev:*` pass
`--env-file=.env`; API `dev` reads `../../.env`; admin Vite/Astro use `envDir: "../../"`; no per-app
env files.

| Variable | Default | Used by |
| --- | --- |
| `APP_ENV` | `dev` | selects `compose.dev.yaml` (dev) or `compose.yaml` (prod) via `bun run compose` (dev injects placeholders; prod requires real values) |
| `DATABASE_URL` | `postgres://app:app@localhost:5432/app` | API / Drizzle |
| `BETTER_AUTH_SECRET` | — (required, ≥32 chars) | API auth signing |
| `BETTER_AUTH_URL` | `http://localhost:3001` | public API origin for auth; prod must be `https://` non-local and equal one `ADMIN_ORIGIN` entry |
| `PORT` | `3001` | API |
| `ADMIN_ORIGIN` | `http://localhost:3002,http://localhost:5173` | admin origins: CORS, mutations, better-auth trusted origins (prod `${ADMIN_ORIGIN:?}`, every entry `https://` non-local); public site not trusted |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@petrik.hu` / dev password | seeded admin (prod refuses dev defaults) |
| `ADMIN_RESET_PASSWORD` | `false` | reset the seeded admin password once (`site_settings` marker) |
| `TRUST_PROXY` | `false` | trust only `cf-connecting-ip` for admin/auth rate limits; prod `compose.yaml` sets `"true"` behind the sole tunnel that overwrites it (`x-forwarded-for` is ignored) |
| `SEED_DIR` | `apps/api/seed` | optional legacy content seed folder |
| `LEGACY_MEDIA_BASE_URL` | `https://petrik.hu` | one-time legacy media/seed backfill |
| `FILC_API_URL` | `https://filc.petrik.hu/api` | room counts in `/api/stats` |
| `VITE_API_URL` | `http://localhost:3001` | admin browser → API base |
| `PUBLIC_SITE_URL` | `http://localhost:4321` | canonical/OG/sitemap/RSS origins + email links (Docker `:3003`; prod must be `https://` non-local) |
| `API_INTERNAL_URL` | `http://localhost:3001` | Astro server API reads (Docker `http://api:3001`) |
| `RESEND_API_KEY` / `MAIL_FROM` | — (optional) | workflow email via Resend (skipped when unset) |
| `SITE_ORIGIN` / `ADMIN_ORIGIN` / `BETTER_AUTH_URL` / `PUBLIC_SITE_URL` / `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` / `CLOUDFLARE_TUNNEL_TOKEN` | required with `APP_ENV=prod` | prod `compose.yaml` stack (`tunnel` included; no published host ports); `BETTER_AUTH_URL` equals one `ADMIN_ORIGIN` entry and all origins are real `https://` non-local |

Rate limits, admin-origin, JSON content-type rules: `AGENTS.md` Hard rules (HTTP/CSRF, Limits/proxy).

## If you want to change X, edit Y

| Change | Edit |
| --- | --- |
| Public page/copy/menu/translation | `apps/web/src/pages` (EN `pages/en/`), `components/`, `lib/site.ts` (`MENUS`), `lib/i18n.ts` (`TRANSLATIONS`); `.agents/skills/create-petrikhu-web-page/SKILL.md` |
| Admin UI/i18n/API client | `apps/admin/src/{pages,components,lib}`; shared UI `packages/ui` |
| API route/auth/upload/workflow/OpenAPI | `apps/api/src/{routes,middleware,lib,validation,openapi}.ts`; mirror OpenAPI |
| DB tables/migrations | `apps/api/src/db/schema.ts` → `bun run db:generate` → commit `apps/api/drizzle/` SQL+meta |
| Shared Zod/permissions/responses | `packages/contracts/src/*.ts` (export `index.ts`); `packages/contracts/tests` |
| Shared primitive/theme/TS/assets | `packages/ui/src/{components,theme.css}`; `packages/tsconfig/*.json`; `packages/assets/public/` → `bun run --cwd packages/assets sync` |
| Tests/docs/commands/CI | `apps/<app>/tests/` or `packages/<pkg>/tests/`; `docs/feature-map.md`, local gitignored `todos.md`, `docs/mistakes.md`, skills; `package.json`, `turbo.json`, `scripts/`, `.github/workflows/ci.yml`, `AGENTS.md`, `compose.yaml`, `apps/*/Dockerfile` |

## Shared packages workflow

- **Contracts:** edit `packages/contracts/src/*.ts`, export `index.ts`; API imports `@petrikhu/contracts`;
  admin re-exports via `apps/admin/src/lib/schemas.ts` (migrate mirrors, no duplicates); mirror
  `apps/api/src/openapi.ts`; update `packages/contracts/tests` + callers/tests; update schemas stay
  explicit-optional (no `.default()`/`.partial()`).
- **UI:** primitives (`Badge`, `Button`, `Dialog`, `Field`, `FormError`, `Input`, `PageHeader`, `Panel`,
  `Select`, `Textarea`) + `cn` in `packages/ui/src`; admin + Astro import `@petrikhu/ui`. Tokens/
  `@font-face` in `packages/ui/src/theme.css` imported by admin `styles.css` + web
  `styles/{theme,globals}.css` (`@source` `packages/ui/src`); no app duplicates; `packages/ui/tests`.
- **Assets:** shared fonts/favicons/logos/placeholder only `packages/assets/public`; app `dev`/`build`
  (or `bun run --cwd packages/assets sync`) copies to `apps/admin/public` + `apps/web/public`.
  Generated copies gitignored — never edit/commit; web-only hero/partners/legacy `media/` stay
  `apps/web/public`.
- **Config:** extend `base.json`/`react.json`; app-only options stay app. Web pins TS 6 (`astro check`
  rejects TS 7); others TS 7.

## Common tasks, step by step

1. **Static page text/links/images:** `apps/web/src/pages/<slug>.astro` (EN `pages/en/`); keep
   `prerender = true`, no `src/lib/api`; `.agents/skills/create-petrikhu-web-page/SKILL.md`
   components/tokens; `bun run verify` + desktop/390 px. Menu `site.ts`; pairs `TRANSLATIONS`
   (`i18n.ts`).
2. **New/existing public page:** `create-petrikhu-web-page`; `pages/<slug>.astro`, `MENUS` if
   navigable, EN copy + `TRANSLATIONS`; verify + browser.
3. **News post:** admin `:3002` **Hírek**, never DB; workflow/audit/`published` per AGENTS Workflow;
   uploads 25 MB, admin nginx 26 MB multipart.
4. **Teachers/documents/media/categories:** admin **Tanárok**, **Dokumentumok**, **Hírek → + Új
   kategória**, media picker; AGENTS Uploads.
5. **API endpoint:** `edit-petrikhu-api`: schema `packages/contracts/src/*Types.ts` → handler → AGENTS server
   rules → mirror `apps/api/src/openapi.ts` (`src/zod-openapi.ts` first import in `index.ts` and `openapi.ts`, extending the contracts Zod subpath). Run
   `bun run --cwd apps/api typecheck && bun run verify`; curl/admin UI; pure-helper tests
   (`apps/api/tests/` or `packages/contracts/tests/`). Keep Origin/JSON; add `ADMIN_ORIGIN` to env
   examples/compose for new origin vars.
6. **DB schema:** edit `apps/api/src/db/schema.ts`, `bun run db:generate`, commit SQL+meta in
   `apps/api/drizzle/`; container migrates on boot; never edit old migrations; AGENTS Seed.
7. **Env var:** `apps/api/src/env.ts`, `.env.example`, `compose.yaml`, env table; AGENTS Auth/deploy.
8. **Roles/permissions:** `packages/contracts/src/permissions.ts` (catalog + defaults); keys stable
   (add, never reuse); AGENTS Users; update `packages/contracts/tests/permissions.test.ts`,
   `apps/api/tests/permissions.test.ts`, admin mirror, AGENTS if rules change.
9. **Shared primitive/token/asset:** `packages/ui` / `packages/assets`; admin + web consume canonical
   package; package tests.
10. **Deploy:** `check-petrikhu-pre-prod` (`verify --docker`, smoke, browser); set `APP_ENV=prod` in
    `.env` and `bun run compose up -d --build` (Launchpad webhook push); invariants AGENTS Auth/deploy.
11. **Failed check:** first failing line, fix root cause, rerun same command; never delete/skip
    test/rule; wrong rule → change rule + docs same diff; doctor `git hooks` fails → `bun run setup`.

## Add-a-feature checklist

- [ ] Read AGENTS + matching skill; name workspace, files, callers, tests.
- [ ] Shared shape/permission change → `packages/contracts` first + tests.
- [ ] Code in owning app/package; no app→app imports; shared code in `packages/`.
- [ ] Reuse shared primitives/tokens/assets; no duplicate schema/component/style/copy; no comments.
- [ ] Test failing without fix in workspace `tests/`; every code change needs tests + lint + typecheck.
- [ ] Scoped `bun run --cwd <workspace> lint`/`test`/`typecheck`, then `bun run lint` +
      `bun run verify --docker`; update docs/feature-map/todos; report exits/unverified.

## Using an AI agent (copy this prompt)

```text
Read AGENTS.md, then the matching skill under .agents/skills/. Read files you change and callers.
Edit only task files; respect workspace boundaries (no app-to-app imports; shared contracts in
packages/contracts, shared UI/tokens in packages/ui, shared assets only packages/assets then sync);
no code comments. Do not read .env values, add dependencies or commit unless asked. Make
smallest complete change; add/update unit test in apps/*/tests or packages/*/tests if logic changes;
update docs/feature-map.md for user-facing changes. Run workspace lint + test + typecheck and
`bun run verify --docker`; report exact commands, exit codes and anything not verified. Stop and ask
before auth, permissions, migrations, data deletion, compose/env topology or deleting tests.
```

Human: exact paths + acceptance criteria; never paste secrets; make the agent drive the real app
(`verify-petrikhu-live-stack`) for UI/API claims; review the diff, not the summary.

## Glossary for newcomers

| Term | Meaning |
| --- | --- |
| Workspace/app | Folder in root workspaces (`apps/*`, `packages/*`); apps deploy and never import each other |
| Contract | Shared Zod schema/type/permission/response in `@petrikhu/contracts` |
| Primitive/token | Shared React component in `@petrikhu/ui` / colour/font variable in `theme.css` |
| Turbo/asset sync | `dev`/`build`/`typecheck`/`test`/`lint` across workspaces; copying `packages/assets/public` to app `public/` |
| Migration/seed | SQL+meta in `apps/api/drizzle/` from `schema.ts`; seed tracks admin/content via `content_seed_state` |
| Compose/better-auth | `compose.dev.yaml` (dev) and `compose.yaml` (prod, Launchpad-safe, no profiles) selected by `APP_ENV` via `bun run compose`; cookie auth with `Origin`+JSON checks |
| Role/workflow | `admin|editor|reviewer|author|inactive` + keys in `packages/contracts`; news `draft→pending→published`, reject→`revision` |
| `/api` proxy/media | Frontends proxy `/api/*`; media URLs root-relative `/api/media/{id}` |
| Doctor/smoke/feature map | Read-only setup check / GET stack check / `docs/feature-map.md` + `synced-at` stale marker |
| Gates/hooks | Repo checks + git hooks enforcing them |

## Must never happen

- Commit `.env`, `apps/api/seed/`, `backups/` or `petrik-seed.tgz`; paste env values in
  prompts/issues/logs; `bun run compose down -v` on a cared-about DB (prod wrapper refuses
  `down -v`/`--volumes`; dev removes `pgdata-dev`); hand-edit committed migrations; force-push
  shared branches.
- Import one app from another (or apps from packages); duplicate shared schemas/primitives/tokens/
  styles/assets; edit generated `apps/*/public` copies; add a second styling system/page builder.
- Break AGENTS Hard rules: unsanitised `contentHtml`/DB HTML, trusted declared MIME, UI-only auth,
  skipped permission/ownership/workflow, over-permission grants, self role/permission edits,
  published `api`/`db`, skipped origin/JSON checks, `TRUST_PROXY` without proxy, dev secrets in prod,
  prod env without compose/`env.ts`/docs, raw colours/new fonts outside `packages/ui/src/theme.css`, `rounded-lg`
  cards, `py-*` sections, public sign-up.
- Add deps without asking; weaken lint/tests/secret scan/hooks; add comments instead of
  names/types/tests/docs; add `TODO`/`FIXME`/`HACK`/`any`; delete AGENTS rules without a gate; leave
  stale docs; ship with `./verify.sh` failing.

## Definition of done

- [ ] Change matches request, no extra scope.
- [ ] Stays in owning workspace/package; shared contracts/UI/tokens/assets edited canonically; no
      app→app imports, duplicates or generated copies.
- [ ] `./verify.sh` exits 0 after last edit (or failing step reported).
- [ ] Every code change has tests + lint + typecheck; changed pure logic test fails if broken.
- [ ] User-facing flow driven per `verify-petrikhu-live-stack`/browser; API/SEO via `bun run smoke`/curl.
- [ ] AGENTS + README/skills if rules changed, feature-map, local gitignored todos match change.
- [ ] No `.env*`, secrets, seed snapshots, generated asset copies or build output in diff.

## Branch protection and required checks

Repository settings are manual owner actions; do not change them through repo code or scripts.

- Protect `main`; require pull requests, at least one review and no direct pushes/force-pushes.
- Require CI checks `CI / Lint, test, typecheck, build`, `CI / Docker images` and `CodeQL`, plus
  Dependabot alerts and the blocking `bun audit --audit-level=high` step in `CI / Lint, test,
  typecheck, build`.
- Triage high/critical audit advisories before merge; record accepted risk and lower-severity
  follow-ups in local `todos.md`. See `docs/security.md` for the triage policy.

## Compose, deploy and troubleshooting

- `compose.yaml` is the Launchpad prod stack (`db`, `api`, `admin`, `web`, `tunnel`; no profiles, no
  published host ports, `pgdata` volume; `x-logging` `json-file` rotation `max-size: 10m`
  `max-file: 3` on every service; exact pinned `postgres:17.12-alpine` and
  `cloudflare/cloudflared:2026.12.2`; `BETTER_AUTH_URL` from its own required env var). Launchpad
  starts every service in the file and ignores Compose profiles, so dev services live only in
  `compose.dev.yaml` (`db`, `api`, `admin`, `web`; loopback ports 5432/3001/3002/3003; separate
  `pgdata-dev` volume; same Postgres pin). `bun run compose up|down|logs` reads `APP_ENV` (default
  `dev`; dev injects placeholder env, prod requires real values) and picks `compose.dev.yaml` or
  `compose.yaml`; `down -v`/`--volumes` is blocked in prod. Backups (`bun run backup`), restore
  drills, uptime checks, log rotation, pre-deploy backup and image rollback: [`docs/operations.md`](docs/operations.md).
- Deployment is a Launchpad compose project: hostnames `petrik.zsombor.dev` (web + `/api` proxy; tunnel
  target `http://web:4321`) and `petrik-admin.zsombor.dev` (admin + `/api` proxy; tunnel target
  `http://admin:80`), via panel Traefik + Cloudflare tunnel or stack `tunnel` (never both); admin
  behind Cloudflare Access. The public web proxy forwards only allowlisted public GET/HEAD API paths
  and blocks admin/auth/me/OpenAPI paths; admin nginx overwrites `X-Forwarded-For`/proto and forwards
  the edge's `CF-Connecting-IP`; the API trusts only edge-overwritten `CF-Connecting-IP`.
  **Prod `TRUST_PROXY="true"` invariant:** keep it true only while exactly one edge overwrites
  `CF-Connecting-IP`, with `api`/`db` unpublished and never two tunnels/proxies (panel Traefik +
  Cloudflare tunnel or stack `tunnel`, never both); do not add another proxy or flip `TRUST_PROXY` to
  `false` as a workaround. Prod requires real https non-local `SITE_ORIGIN`/`ADMIN_ORIGIN`/
  `PUBLIC_SITE_URL`/`BETTER_AUTH_URL` with `BETTER_AUTH_URL` equal to one `ADMIN_ORIGIN` entry (prod
  `env.ts` rejects http/localhost/127.*/::1/`.local`), URL-safe `POSTGRES_PASSWORD` (avoid `@ : / ?`),
  `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), unique `ADMIN_PASSWORD` ≥8 chars, `ADMIN_EMAIL`,
  `CLOUDFLARE_TUNNEL_TOKEN`. Dockerfiles build from repo root copying root lock + `apps/` + `packages/`
  (`.dockerignore` drops docs/tests/seed/agent files); app builds sync `packages/assets/public` first.
  CI mirrors `./verify.sh` + dev/prod compose config + dev/prod image builds +
  `bun audit --audit-level=high` + CodeQL/Dependabot; `./verify.sh` checks both compose files.
- Troubleshooting: `502` site -> `web` listens `4321`, health `/`; no news -> `API_INTERNAL_URL=
  http://api:3001` + `api` health; `/api` 500 -> entry `node server.mjs` (not `dist/server/entry.mjs`);
  admin invalid origin/403 -> `ADMIN_ORIGIN` exact scheme+host (no slash) + request `Origin` allowed
  (public origin rejected for admin writes); JSON 415 -> `Content-Type: application/json`; admin 401
  -> `ADMIN_ORIGIN` + `VITE_API_URL` + nginx `/api/` proxy; API exits -> dev `BETTER_AUTH_SECRET`/
  `ADMIN_PASSWORD` still defaults; 429 -> `TRUST_PROXY=true` behind proxy overwriting client IP;
  tunnel `failed to authenticate` -> rotate `CLOUDFLARE_TUNNEL_TOKEN`; missing `${VAR:?}` -> fill env
  (prod includes `BETTER_AUTH_URL` = one `ADMIN_ORIGIN` entry); backup/restore or log size -> see
  `docs/operations.md`;
  web exit 132 -> CPU lacks AVX2; root `overrides` pins `@astrojs/compiler-binding` 0.5.2 (drop once
  upstream fixes); missing `@petrikhu/*` -> root build context copies `apps/` + `packages/`; shared
  assets missing -> sync from `packages/assets/public`.

## Skills (`.agents/skills/<name>/SKILL.md`)

| Skill | What it does |
| --- | --- |
| `create-petrikhu-web-page` | Create/change Astro pages + components, shared UI, routes/SEO/a11y |
| `edit-petrikhu-api` | Change/review Hono API routes, schemas, permissions, uploads, OpenAPI |
| `edit-petrikhu-admin` | Change/review React admin pages/components/forms/i18n/API client |
| `edit-petrikhu-shared-packages` | Safely change contracts/ui/tsconfig/assets packages + sync |
| `edit-petrikhu-database-seed` | Drizzle schema/migrations/seed/content_seed_state/backfill |
| `add-petrikhu-tests-lint-gates` | Add tests, lint rules/hooks/CI/verify/doctor/Turbo gates |
| `review-petrikhu-changes` | Review changes across trust boundaries, workflow, frontend contracts |
| `check-petrikhu-pre-prod` | Pre-deploy gates: verify/--docker, smoke, browser |
| `verify-petrikhu-live-stack` | Launch, doctor and drive live stack with evidence |
| `audit-petrikhu-security` | Read-only trust-boundary security audit |
| `audit-petrikhu-a11y-seo` | Accessibility + SEO audit for Astro web + React admin |
| `simplify-petrikhu-code` | Ponytail smallest safe reduction with measured proof |

## Where to look next

`AGENTS.md` · `docs/feature-map.md` · `docs/operations.md` · local gitignored `todos.md` ·
`docs/mistakes.md` · `.agents/skills/<name>/SKILL.md` (full list above).
