---
name: petrik-admin
description: Change or review the petrikhu React admin in apps/admin. Use for admin pages, components, dialogs, forms, i18n strings, permissions UI or the admin API client.
---

# petrikhu admin changes

`AGENTS.md` owns the hard rules and gates; this skill carries the execution sequence for
`apps/admin`.

Does not do: API server rules (`petrik-api`), public-site pages (`petrik-web-pages`).

## Inputs

- The admin screen/flow to change and the permission keys or API endpoints it uses.

## Steps

1. Read the target page/component, `src/lib/ui.ts`, `src/lib/i18n.tsx`, `src/lib/api.ts`,
   `src/lib/schemas.ts` and the relevant API route/schema. Done when you know the response shape,
   required permissions and existing shared recipes.
2. Implement UI with React 19 + React Compiler (Vite + `@rolldown/plugin-babel`), React Router,
   Tailwind v4 through `@tailwindcss/vite`, Zod and TipTap. `src/styles.css` contains only the
   Tailwind import, `@theme` tokens, `@font-face` and reduced-motion rules; structural classes live
   in JSX and repeated recipes are exported class strings from `src/lib/ui.ts` (focus rings use
   accent-dark). Visual language: page `#F1EBDF`, surfaces `#FFFFFF`, ink `#16211D`, green
   `#2B8272`, Archivo body, Newsreader headings, faint `#5F675F`. Add every new chrome string to
   the HU/EN dictionary in `src/lib/i18n.tsx`. Done when no component CSS, second styling system,
   or unlocalized chrome string was added.
3. Wire permissions and server actions: `ProtectedLayout` loads `GET /api/me/permissions` into
   `PermissionsContext`, force-refetches the session on mount, and keeps the skip link + `main#main`.
   Use `usePermissions()` for visibility; render post actions from server `post.actions`; show API
   403 errors, never bypass. No register route; accounts are created in Felhasználók by an admin.
   Seeded admin cannot be deleted/demoted; role is shown/changed inline where the API permits; admin
   targets need an admin actor. Editing a post calls `getAdminPost(id)`; plain `content` is HTML-
   escaped before TipTap; empty content must fail validation (never copy the title). Media and
   documents go through `MediaPickerDialog` (60-row pages, `q` search, **Továbbiak betöltése** —
   keep pagination, keyboard-reachable upload, named delete buttons, stale-response guard); post
   categories use the API select + **+ Új kategória** dialog. Create/edit forms live in `Dialog`
   (focus trap/restore/Escape). Field errors carry `role="alert"` + `aria-invalid`/`aria-describedby`;
   form-level errors role alert; success text `role="status" aria-live="polite"`. Done when the UI
   cannot present an action the API would reject and keyboard/focus/Escape work in dialogs.
4. Verify: `bun run --cwd apps/admin typecheck` and `bun run --cwd apps/admin build` (exit 0); drive
   the changed flow against a local API (`verify-petrikhu` skill), including the HU/EN switch and
   keyboard-only dialog/menu use. If runtime testing was not possible, state that.
5. Deployment config: `apps/admin/index.html` has `lang="hu"`; `apps/admin/nginx.conf` carries
   security headers (`nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, CSP
   `frame-ancestors 'none'`), single immutable Cache-Control for `/assets/`, long cache for
   `/fonts/`+`/img/`, and `client_max_body_size 26m` on `/api/` for 25 MB uploads. Keep them when
   editing the config.

## Output

Files changed, commands run with exit codes, manual flows exercised, and anything left unverified.
