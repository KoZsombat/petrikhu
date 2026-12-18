---
name: edit-petrikhu-admin
description: Change or review the petrikhu React admin in apps/admin. Use for admin pages, components, dialogs, forms, i18n strings, permissions UI or the admin API client.
---

# Editing the petrikhu admin

`AGENTS.md` owns the hard rules and gates/workspace boundaries; this skill is the execution sequence
for `apps/admin` (consuming shared `@petrikhu/ui`, `@petrikhu/contracts`, `@petrikhu/assets`). Does
not do: API server rules (`edit-petrikhu-api`), public pages (`create-petrikhu-web-page`). No code
comments.

## Inputs

- The admin screen/flow and the permission keys or API endpoints it uses.

## Steps

1. Read target page/component, `apps/admin/src/lib/ui.ts`, `lib/i18n.tsx`, `lib/api.ts`,
   `lib/schemas.ts`, relevant API route/schema (`apps/api/src/routes/*`), shared schema in
   `packages/contracts/src/`, shared primitive in `packages/ui/src/components/`. Done when you know
   response shape, required permissions, shared primitives and recipes.
2. React 19 + Compiler (Vite + `@rolldown/plugin-babel`), Router, Tailwind v4
   (`@tailwindcss/vite`), Zod, TipTap. `apps/admin/src/styles.css` holds only Tailwind import,
   `@import "@petrikhu/ui/theme.css"`, `@source` for `packages/ui/src` (and reduced-motion);
   shared tokens/palette/`@font-face` live in `packages/ui/src/theme.css` — no app-local copy.
   Shared React primitives (`Badge`, `Button`, `Dialog`, `Field`/`FieldError`, `FormError`, `Input`,
   `PageHeader`, `Panel`, `Select`, `Textarea`) come from `@petrikhu/ui`; keep admin-specific
   components in `apps/admin/src/components/` and repeated app recipes as class strings in
   `lib/ui.ts` (focus rings accent-dark). New chrome strings go in HU/EN `lib/i18n.tsx`. Shared
   assets live in `packages/assets/public` and sync into `apps/admin/public` on dev/build. Done when
   no component CSS, second styling system, duplicate shared primitive, unlocalized chrome string or
   hand-edited generated asset copy was added.
3. Wire UI to server authority per `AGENTS.md` Hard rules (Frontend/Users): `ProtectedLayout` loads
   `GET /api/me/permissions` into `PermissionsContext`, refetches session on mount; `usePermissions()`
   visibility; actions from server `post.actions`; show 403, never bypass; role inline where API
   permits; `getAdminPost(id)` for edits; empty content fails validation (never copy title).
   Media/documents via `MediaPickerDialog` (60-row pages, `q`, **Továbbiak betöltése** — keep
   pagination, keyboard upload, named delete, stale-response guard); categories via API select + **+
   Új kategória**. Create/edit in shared `Dialog` (`@petrikhu/ui`, focus trap/restore); field errors
   `role="alert"` + `aria-invalid`/`aria-describedby`; form errors role alert; success
   `role="status" aria-live="polite"`. Done when UI can't present actions the API rejects and
   keyboard/focus/Escape work.
4. Shared schemas: shared response/actions/status/permission schemas come from
   `@petrikhu/contracts` (re-exported through `apps/admin/src/lib/schemas.ts`); do not duplicate
   shared schema/limits locally — migrate local mirrors when touched; tests in
   `apps/admin/tests/` and `packages/contracts/tests/`. Run `bun run --cwd apps/admin lint`,
   `test`, `typecheck`, `build` all exit 0; drive changed flow against local API
   (`verify-petrikhu-live-stack`), HU/EN switch and keyboard-only dialog/menu; state if runtime
   testing was not possible. Before finishing, `bun run verify --docker` exits 0.
5. Deployment config: `apps/admin/index.html` `lang="hu"`; `apps/admin/nginx.conf` security headers
   (`nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, CSP `frame-ancestors
   'none'`), single immutable Cache-Control `/assets/`, long cache `/fonts/`+`/img/`,
   `client_max_body_size 26m` on `/api/` for 25 MB uploads; keep them when editing. Workspace
   Dockerfile builds from repo root context (copies `apps` + `packages` + root lock), and its build
   syncs shared assets before Vite builds.

## Output

Files changed, commands with exit codes, manual flows exercised, anything unverified.
