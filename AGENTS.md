# AGENTS.md — working manual

Read this + matching `.agents/skills/<name>/SKILL.md` before editing. `README.md` = intern handbook
(setup/commands/env/recipes); `CREATE.md` = public-page contract; `docs/`, `todos.md` = facts/gaps;
skills = on-demand workflows. Never invent pages/deps/config; update the owning doc, never duplicate.

## Repo

Stacks: `README.md` What this is. DB content (only six tables): **posts, teachers, documents, post
categories, media, site_settings**; other public pages static Astro. Paths:
`apps/api/src/{env,index,auth,permissions,validation,openapi}.ts`,
`{routes,types,lib,middleware,db}`, `apps/api/drizzle/`, `apps/admin/src/{pages,components,lib}/`,
`apps/web/src/{pages,components,layouts,lib,styles}/`, `tests/`, `apps/api/tests/`, `scripts/`,
`docs/`, `.agents/skills/`, `.githooks/`.

## Commands

Commands: `README.md`. `bun run setup` (hooks+doctor) · `test` (34) · `db:seed` · `verify`/`verify
--docker` · prod `compose.prod.yaml` (`deploy.md`). After last edit run `verify --docker` (narrower
gate only pure renames); report command, exit code, unverified items. Never skip/delete gates/tests.

## Gates

`lint` (`scripts/lint.ts`): **comments banned** in app code, tests, scripts, hooks + committed configs
(exempt: shebangs, `.env*.example`, committed SQL migrations; explain via names/types/tests/docs);
tokens/no raw hex + section/card (`CREATE.md`); no `any`, import boundaries, no TODO/FIXME/HACK;
Markdown allowlist (`README/AGENTS/CREATE/deploy/todos/THIRD_PARTY_NOTICES`, `docs/`, skills).
`bun test` (`tests/`, `apps/api/tests/`): sanitizer, MIME sniff, permissions, media URLs,
dates/YouTube, update schemas, JSON type. `secret-scan`+pre-commit: no tracked secrets/env files
(except `*.example`)/keys/seed snapshots. `verify --docker`/CI: typecheck+builds+compose.
`check:features`: feature-map exists with valid marker, paths/stale. Skills/review: authority,
workflow, CSRF, seed, a11y, deploy. Replay proofs: `docs/mistakes.md`.

## Hard rules

- **Data scope:** only the six tables; no page builder/JSON block renderer; grep/reuse existing
  helpers/components.
- **Untrusted HTML:** every `contentHtml` write calls `sanitizePostHtml`
  (`apps/api/src/lib/sanitize.ts`); public renders via `set:html`; admin plain `content` escaped
  before TipTap (`PostsPage.tsx` `contentToHtml`); legacy seeded HTML stays until re-saved.
- **Workflow** (`routes/posts.ts`): `draft→pending→published`, reject→`revision→pending`; `canEdit` =
  own draft/revision + `posts.update` OR pending + `posts.review`; `status` authoritative, `published`
  derived, `publishedAt` only at approval; transitions + `post_audit_log` in one transaction with
  status/ownership predicates in `UPDATE`/delete `WHERE` (race→409); reject needs note; approve needs
  `posts.publish`; submit locks for author; public order `coalesce(publishedAt, createdAt) DESC`.
- **Users** (`routes/users.ts`): roles `admin|editor|reviewer|author|inactive` + valid extra
  permissions; `admin` all. Grants/roles/removals within actor permissions (`exceedsActor`); no
  managing/deleting higher-permission or admin accounts unless admin; no self role/permission edits;
  seeded admin protected; DELETE with authored posts→409; creation dedupes permissions and cleans up
  on failure; `PUT {}`→400; public sign-up blocked at HTTP layer.
- **HTTP/CSRF:** cookie `/api/admin/*` + `/api/me/*` mutations require `Origin` in `env.adminOrigins`
  (`ADMIN_ORIGIN`, admin only — never public site); better-auth `trustedOrigins` = `env.adminOrigins`;
  `validateJson` requires `application/json`/`application/*+json` (415), multipart only uploads.
- **Uploads:** `contentMatchesMime` + allowlist + 25 MB; early `Content-Length` 413; own-property
  MIME/container maps; URLs root-relative `/api/media/{id}`; `protected`: write with file→400, public
  `file: null`, admin keeps it; updates reject `{}` and cannot change `id`; media delete does not
  check references yet (check before deleting).
- **Limits/proxy:** `/api/auth/*` 30/min, `/api/admin/*` 300/min; public reads/media unthrottled
  (`todos.md`). `TRUST_PROXY=true` only behind edge overwriting `cf-connecting-ip`/`x-forwarded-for`;
  `api`/`db` never published.
- **Auth/deploy:** better-auth `cookiePrefix: "petrik"`; prod refuses dev `BETTER_AUTH_SECRET`/
  `ADMIN_PASSWORD`; admin behind Cloudflare Access; admin nginx security headers on frontend
  locations only (never duplicate API headers), immutable `/assets/` cache, `client_max_body_size
  26m` on `/api/`; `ADMIN_ORIGIN` reaches API via `compose.prod.yaml`; `SITE_ORIGIN`, `ADMIN_ORIGIN`,
  `PUBLIC_SITE_URL`, `BETTER_AUTH_URL` real https origins; `.env` local, `.env.prod` prod, never
  commit.
- **Seed:** content/legacy runs once via `content_seed_state` (`in_progress` resumes empty tables
  after crash; `done` stops content/legacy); missing seed files skip both with zero network; existing
  content (except media) skips inserts then backfills once; admin/default settings run each boot;
  `seedTeacherPhotos` returns before fetching when all teachers have photos; legacy categories emit
  all changes incl. empty and keep secondary categories primary elsewhere.
- **Frontend:** one `h1`, skip link + `main#main`, keyboard nav (`<details>/<summary>`), real
  links/buttons, alt text, reduced motion, EN defaults on `/en/*`; `petrikfaint` = `#5f675f`. Admin
  tokens `styles.css`, classes `ui.ts`, chrome `i18n.tsx`, `Dialog` focus trap/restore,
  `MediaPickerDialog` keyboard + race guard, field errors `role="alert"` + aria-describedby.
- **Docs:** update this file for commands/architecture/contracts; `CREATE.md` for page
  rules/components; `README.md` for steps; `deploy.md` for deploy; feature map for user-facing paths;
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
new dependencies, prod compose/env topology, deleting tests/rules, destructive commands, `.env*`
values.

## Mistakes

Repeated mistake → gate + replay proof in `docs/mistakes.md` (e.g. Zod 4 `.partial()` on update
schemas injects defaults; write explicit optional fields). Never add a second convention, claim done
after typecheck only, or leave docs/feature-map/todos stale.

## Gotchas

`apps/web` pins TS 6 (`astro check` rejects TS 7). `apps/api/seed` is gitignored; missing snapshot
starts empty, admin still seeds. Legacy emoji slugs may store literal `%f0...`: `GET
/api/posts/:slug` accepts decoded forms; canonical/sitemap use DB slug.
