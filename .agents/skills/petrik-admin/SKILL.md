---
name: petrik-admin
description: Change or review the petrikhu React admin in apps/admin. Use for admin pages, components, dialogs, forms, i18n strings, permissions UI or the admin API client.
---

# petrikhu admin changes

`AGENTS.md` owns the hard rules and gates; this skill is the execution sequence for `apps/admin`.
Does not do: API server rules (`petrik-api`), public pages (`petrik-web-pages`).

## Inputs

- The admin screen/flow and the permission keys or API endpoints it uses.

## Steps

1. Read target page/component, `src/lib/ui.ts`, `src/lib/i18n.tsx`, `src/lib/api.ts`,
   `src/lib/schemas.ts`, relevant API route/schema. Done when you know response shape, required
   permissions and shared recipes.
2. React 19 + Compiler (Vite + `@rolldown/plugin-babel`), Router, Tailwind v4
   (`@tailwindcss/vite`), Zod, TipTap. `styles.css` holds only Tailwind import, `@theme` tokens
   (palette), `@font-face`, reduced-motion; structural classes in JSX; repeated recipes are exported
   class strings in `ui.ts` (focus rings accent-dark). New chrome strings go in HU/EN `i18n.tsx`.
   Done when no component CSS, second styling system or unlocalized chrome string was added.
3. Wire UI to server authority per `AGENTS.md` Hard rules (Frontend/Users): `ProtectedLayout` loads
   `GET /api/me/permissions` into `PermissionsContext`, refetches session on mount; `usePermissions()`
   visibility; actions from server `post.actions`; show 403, never bypass; role inline where API
   permits; `getAdminPost(id)` for edits; empty content fails validation (never copy title).
   Media/documents via `MediaPickerDialog` (60-row pages, `q`, **Továbbiak betöltése** — keep
   pagination, keyboard upload, named delete, stale-response guard); categories via API select + **+ Új
   kategória**. Create/edit in `Dialog`; field errors `role="alert"` + `aria-invalid`/
   `aria-describedby`; form errors role alert; success `role="status" aria-live="polite"`. Done when
   UI can't present actions the API rejects and keyboard/focus/Escape work.
4. Verify `bun run --cwd apps/admin typecheck` + `build` exit 0; drive changed flow against local API
   (`verify-petrikhu`), HU/EN switch and keyboard-only dialog/menu; state if runtime testing was not
   possible.
5. Deployment config: `apps/admin/index.html` `lang="hu"`; `apps/admin/nginx.conf` security headers
   (`nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, CSP `frame-ancestors
   'none'`), single immutable Cache-Control `/assets/`, long cache `/fonts/`+`/img/`,
   `client_max_body_size 26m` on `/api/` for 25 MB uploads; keep them when editing.

## Output

Files changed, commands with exit codes, manual flows exercised, anything unverified.
