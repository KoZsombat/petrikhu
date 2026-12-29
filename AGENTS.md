# AGENTS.md — working manual

Read this + matching `.agents/skills/<name>/SKILL.md` before editing. `README.md` = setup/workspace
map/commands/env/recipes; `docs/`, local gitignored `todos.md` = facts/gaps; skills = workflows
(`.agents/skills/create-petrikhu-web-page/SKILL.md` = public page + shared UI contract). Never
invent pages/deps/config; update owning doc, never duplicate.

## Repo

Stacks `README.md`. DB content (six tables): **posts, teachers, documents, post categories, media,
site_settings**; other public pages static Astro. Bun workspaces (`apps/*`, `packages/*`) + Turbo
(`turbo.json`). Paths: `apps/api/src/{env,index,auth,validation,openapi,zod-openapi}.ts`,
`apps/api/src/{routes,middleware,lib,db}/`, `apps/api/drizzle/`, `apps/api/tests/`,
`apps/admin/src/{pages,components,lib}/`, `apps/admin/tests/`,
`apps/web/src/{pages,components,layouts,lib,styles}/`, `apps/web/tests/`,
`packages/contracts/src/` (`*Types.ts`, `permissions.ts`, `responses.ts`, `index.ts`),
`packages/ui/src/` (`components/`, `lib/`, `theme.css`, `index.ts`), `packages/tsconfig/{base,react}.json`,
`packages/assets/{public,src/sync.ts}`, `packages/*/tests/`, root `package.json`, `turbo.json`,
`scripts/`, `docs/`, `.agents/skills/`, `.githooks/`. Apps never import apps; packages never import
apps; relative imports never escape app `src/` or a package.

## Commands

`README.md`. Root: `setup` (hooks+doctor) · Turbo `dev`/`build`/`typecheck`/`test`/`lint` ·
per-package `bun run --cwd <apps|packages>/<name> <script>` · `db:seed` · `./verify.sh` (runs
`verify --docker` + dev `compose.dev.yaml`/prod `compose.yaml` config; extra args forwarded) · `verify` ·
`doctor` · `smoke` · `secret-scan` · `check:features` · `backup` (pg_dump via selected compose db;
see `docs/operations.md`) · `compose up|down|logs` wrapper (`APP_ENV=dev|prod`, default `dev`).
CI `.github/workflows/ci.yml` mirrors `./verify.sh` + both compose configs + dev/prod image builds +
dependency/CodeQL scans; `.github/workflows/integration.yml` runs Postgres-backed auth/CSRF/
permission/workflow/upload integration tests when `TEST_DATABASE_URL` is set. After last edit run `./verify.sh`
(narrower gate only pure renames); report command/exit/unverified. Every code change needs tests +
lint + typecheck. Never skip/delete gates/tests.

## Gates

- `lint` (Turbo `scripts/lint.ts` per workspace): **comments banned** in app/package code, tests,
  scripts, hooks + committed configs (exempt: shebangs, `.env*.example`, committed SQL migrations;
  explain via names/types/tests/docs); tokens/no raw hex + section/card
  (`create-petrikhu-web-page`); no `any` in
  apps/packages; import boundaries (cross-app, import direction, package escapes); no TODO/FIXME/HACK;
  Markdown allowlist (`README/AGENTS/THIRD_PARTY_NOTICES`, `docs/`, `packages/*/README.md`,
  `.agents/skills/*/SKILL.md`; local gitignored `todos.md`).
- `bun run test` (Turbo `bun test` per workspace; tests `apps/*/tests/`, `packages/*/tests/`):
  sanitizer, MIME sniff, permissions, media URLs, dates/YouTube, update schemas, JSON type, env/http
  helpers, DB timestamps, seed utils, admin schemas/error helper, asset sync, tsconfig bases, UI
  components/theme, contracts; Postgres integration tests (`apps/api/tests/integration/`, CI service
  job) cover login/session on the admin origin, CSRF, permissions, workflow races, protected uploads.
- `secret-scan` + pre-commit (`.githooks/pre-commit`: staged secret scan + lint + tests): no tracked
  secrets/env files (except `*.example`)/keys/seed snapshots.
- `./verify.sh` (`verify --docker`) / pre-push / CI: lint+tests+secret-scan+typecheck+build+feature-map
  with strict feature map; `--docker` validates dev `compose.dev.yaml` + prod `compose.yaml` with
  placeholder env; CI also runs blocking `bun audit --audit-level=high`, CodeQL, Dependabot and builds
  dev+prod images.
- Branch protection: `main` requires PR review, no direct pushes/force-pushes and required checks
  `CI / Lint, test, typecheck, build`, `CI / Docker images`, `CodeQL`; owner applies these GitHub
  settings manually (see README.md), never via repo code.
- `check:features`: map exists + valid marker/paths/stale; maps app paths + workspace platform paths
  (`packages/*`, `turbo.json`, `package.json`); stale warns, `STRICT=1` fails.
- Skills/review: authority, workflow, CSRF, seed, a11y, deploy, workspace boundaries, shared
  contracts/UI/assets, no duplicates; `review-petrikhu-changes`, `audit-petrikhu-security`,
  `audit-petrikhu-a11y-seo`, `simplify-petrikhu-code`. Replay proofs: `docs/mistakes.md`.

## Hard rules

- **Workspace:** apps never import apps; shared logic/Zod schemas/types/permissions/responses/settings
  only in `@petrikhu/contracts` (`packages/contracts/src/*`, exported `index.ts`); shared React
  primitives/theme tokens only in `@petrikhu/ui` (`packages/ui/src/components`, `theme.css`, exported
  `index.ts`) used by admin TSX + Astro web; shared TS bases only `@petrikhu/tsconfig`; shared
  fonts/icons/logos/teacher-placeholder only `packages/assets/public`, then sync (`bun run --cwd
  packages/assets sync` / app dev+build) into app `public/` — never edit/commit generated copies.
  Each package owns its source/tests; edit shared code there + update consumers. Packages never
  import apps; relative imports never leave package/app. No duplicate schemas/components/styles/
  second styling convention. Every code change needs tests + lint + typecheck; no comments
  (`TODO`/`FIXME`/`HACK`/`any` banned).
- **Data scope:** only six tables; no page builder/JSON block renderer; reuse helpers/components
  (`@petrikhu/ui`, `@petrikhu/contracts`).
- **Untrusted HTML:** every `contentHtml` write calls `sanitizePostHtml`
  (`apps/api/src/lib/sanitize.ts`); public renders via `set:html`; admin plain `content` escaped before
  TipTap (`PostsPage.tsx` `contentToHtml`); legacy seeded HTML stays until re-saved.
- **Workflow** (`routes/posts.ts`): `draft→pending→published`, reject→`revision→pending`; `canEdit` =
  own draft/revision + `posts.update` OR pending + `posts.review`; `status` authoritative, `published`
  derived, `publishedAt` only at approval; transitions + `post_audit_log` in one transaction with
  status/ownership predicates in `UPDATE`/delete `WHERE` (race→409); reject needs note; approve needs
  `posts.publish`; submit locks for author; public order `coalesce(publishedAt, createdAt) DESC`.
- **Users** (`routes/users.ts`): roles `admin|editor|reviewer|author|inactive` + valid extra
  permissions from `packages/contracts/src/permissions.ts`; `admin` all. Grants/roles/removals within
  actor permissions (`exceedsActor`); no managing/deleting higher-permission or admin accounts unless
  admin; no self role/permission edits; seeded admin protected; DELETE with authored posts→409;
  creation dedupes permissions + cleans up on failure; `PUT {}`→400; public sign-up disabled in
  better-auth config and all sign-up path variants return 403; seeded admin identity recorded in
  `site_settings`; reset flag consumed once and never promotes an unrelated account.
- **HTTP/CSRF:** cookie `/api/admin/*` + `/api/me/*` mutations require `Origin` in `env.adminOrigins`
  (`ADMIN_ORIGIN`, admin only — never public site); better-auth `trustedOrigins` =
  `env.adminOrigins`; `validateJson` requires `application/json`/`application/*+json` (415),
  multipart only uploads; OpenAPI `/openapi.json` + `/docs` require admin auth; public web proxy
  allowlists only public GET/HEAD API paths and strips client proxy headers.
- **Uploads:** `contentMatchesMime` + allowlist + 25 MB; early `Content-Length` 413; own-property
  MIME/container maps; structured ZIP/OLE Office validation; streaming `bodyLimit` on uploads;
  non-raster media `Content-Disposition: attachment` + sandbox CSP; media URL fields allow only
  root-relative `/api/media/...`/`/media/...` or `https://` and normalize at render; teacher email
  validates email; `protected`: write with file→400, public `file: null`, admin keeps it; updates
  reject `{}` + cannot change `id`; media delete does not check references yet (check before deleting).
- **Limits/proxy:** `/api/auth/*` 30/min, `/api/admin/*` 300/min; public reads/media unthrottled
  (local gitignored `todos.md`); stats cached, media ETag/304 + zero-copy, literal search escape and
  offset bounds; `TRUST_PROXY=true` only behind one edge overwriting `cf-connecting-ip` (only that
  header is trusted); admin nginx overwrites `X-Forwarded-For` and proto; `api`/`db` never published.
- **Auth/deploy:** better-auth `cookiePrefix: "petrik"`; prod refuses dev `BETTER_AUTH_SECRET`/
  `ADMIN_PASSWORD`; admin behind Cloudflare Access; admin nginx security headers frontend locations
  only (never duplicate API headers), immutable `/assets/` cache, `client_max_body_size 26m` on
  `/api/`; `ADMIN_ORIGIN` reaches API in `compose.yaml` prod stack; `SITE_ORIGIN`, `ADMIN_ORIGIN`,
  `PUBLIC_SITE_URL`, `BETTER_AUTH_URL` real https origins; one root `.env` (`APP_ENV=dev|prod`, dev
  wrapper injects placeholders, prod requires real values), never commit; Launchpad ignores profiles,
  so `compose.yaml` is prod-only with no host ports and `tunnel` included; local dev uses
  `compose.dev.yaml` with loopback ports and its own volume.
- **Seed:** content/legacy runs once via `content_seed_state` (`in_progress` resumes empty tables;
  `done` stops content/legacy); missing seed files skip both with zero network; existing content
  (except media) skips inserts then backfills once; admin/default settings run each boot;
  `seedTeacherPhotos` returns before fetching when all teachers have photos and validates photo
  schemes; seeded HTML is sanitized, seeded media checks allowlist/sniff/25 MB, legacy categories emit
  all changes incl. empty + keep secondary categories primary elsewhere; post category mutations
  require `posts.review` and rename/delete handle `extraCategories`.
- **Frontend:** one `h1`, skip link + `main#main`, keyboard nav (`<details>/<summary>`), real
  links/buttons, alt text, reduced motion, EN defaults on `/en/*`; `petrikfaint` = `#606a68`;
  public and admin surfaces borderless with neutral tonal fills (`petrikink` `#16211d`, `rounded-2xl`/`rounded-3xl`,
  one dark ink anchor per page), mint reserved for small accents/hover states, buttons/chips pill-shaped;
  no border/shadow/glow/blur/gradient classes, uppercase eyebrows, decorative reveal motion, hover-lift
  shadows, `→` label chains or arbitrary pixel utilities (`[...px]`) in Tailwind; use the standard scale
  or relative units. Landing `Hero` may use the school-connected constellation canvas (flat strokes,
  reduced-motion static, no glow/shadow). Shared
  tokens/fonts `packages/ui/src/theme.css` imported by admin `styles.css` + web styles; shared
  primitives `@petrikhu/ui` (e.g. `Dialog` focus trap/restore, `PageHeader`, `Button`, `Field`,
  `Panel`) used by admin + Astro; admin app recipes `apps/admin/src/lib/ui.ts`, chrome
  `apps/admin/src/lib/i18n.tsx`, `MediaPickerDialog` keyboard + race guard, field errors `role="alert"`
  + aria-describedby. No duplicate primitive/second styling system.
- **Docs:** update this file for commands/architecture/contracts/workspace;
  `create-petrikhu-web-page` for page rules/shared UI/components/assets; `README.md` for
  steps/workspace map/recipes/compose; feature map for user-facing + workspace platform paths; local
  gitignored `todos.md` for fixes/findings; skills when workflow paths/gates change.

## Routing

| Task | Read first | Done when |
| --- | --- | --- |
| shared contract/UI/token/tsconfig/asset | `edit-petrikhu-shared-packages` + Workspace rule | package tests+lint (+typecheck where defined); consuming apps typecheck/build |
| public page/component/style/chrome | `create-petrikhu-web-page` | workspace lint+test+typecheck+build; desktop+390 px driven |
| API route/schema/permission/upload/workflow/OpenAPI | `edit-petrikhu-api` | lint+test+typecheck+verify; branches exercised |
| admin page/form/dialog/i18n/media | `edit-petrikhu-admin` | admin lint+test+typecheck+build; flow driven; 403 respected |
| DB schema/migrations/seed/backfill | `edit-petrikhu-database-seed` | migration SQL+meta; seed tests; lint+test+typecheck+verify |
| tests/lint rule/hooks/CI/verify/doctor | `add-petrikhu-tests-lint-gates` | failing replay proof + lint/tests/typecheck/verify |
| review diff/PR | `review-petrikhu-changes` | each seam verdict+evidence; unverified listed |
| security/trust-boundary audit | `audit-petrikhu-security` | findings severity+file:line+input+fix+test; no live probe |
| accessibility/SEO audit | `audit-petrikhu-a11y-seo` | findings + browser/smoke evidence; verified/unverified |
| simplify/delete dead code | `simplify-petrikhu-code` | measured baseline→result; gates pass; behavior/docs kept |
| pre-deploy | `check-petrikhu-pre-prod` | `verify --docker` (dev+prod compose configs) + live smoke/browser |
| launch/prove stack | `verify-petrikhu-live-stack` + `docs/feature-map.md` | launch, doctor, drive feature, evidence, cleanup |

## Workflow

1. Read this + matching skill + target/callers until contracts/callers/gates/workspace boundaries named.
2. Smallest complete root-cause change in owning app/package; no wrappers/placeholders/unrelated
   cleanup; ask before deps.
3. Tests for changed pure logic (`apps/*/tests/`, `packages/*/tests/`); every code change needs tests +
   lint + typecheck; prove tests fail without fix.
4. Run scoped `bun run --cwd <workspace> lint/test/typecheck`, then `./verify.sh`; drive
   UI/API/SEO claims (`verify-petrikhu-live-stack`, smoke, browser).
5. Update owning docs + feature map + local gitignored `todos.md` in same diff.

**Ask first:** auth/permission model changes, data deletion/cascades, migrations on existing data, new
dependencies, compose/env topology, deleting tests/rules, destructive commands, `.env*` values.

## Mistakes

Repeated mistake → gate + replay proof in `docs/mistakes.md` (e.g. Zod 4 `.partial()` update schema
default injection → explicit optional fields; cross-app/package import; duplicate shared
schema/primitive; shared asset edited in app public). Never add second convention, claim done after
typecheck only, or leave docs/feature-map/local todos stale.

## Gotchas

`apps/web` pins TS 6 (`astro check` rejects TS 7) + extends `../../packages/tsconfig/base.json` +
`astro/tsconfigs/strict`; others TS 7; shared `contracts`/`ui`/`tsconfig`/`assets` export source/config
directly (no build step); `bun run dev` is Turbo persistent across apps; app dev/build syncs
`packages/assets/public` into app `public/`. `apps/api/seed` gitignored; missing snapshot starts empty,
admin still seeds. Legacy emoji slugs may store literal `%f0...`: `GET /api/posts/:slug` accepts
decoded forms; canonical/sitemap use DB slug.
