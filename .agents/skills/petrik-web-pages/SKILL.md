---
name: petrik-web-pages
description: Add or change public pages in apps/web following CREATE.md. Use for petrikhu Astro pages, components, styling, static content or page metadata.
---

# Public web pages

   `CREATE.md` owns the page skeleton, tokens, component catalog and data API. `bun run lint` enforces
   the machine rules (tokens, section backgrounds/padding, card contract, import boundaries). Read
   both before editing; do not duplicate their contents here. Keep the accessibility baseline: skip
   link + `main#main` in `Layout`, one `h1`, keyboard `<details>/<summary>` nav, localized defaults
   on `/en/*`, visible focus, reduced-motion, alt text and named gallery links, contrast tokens.

Does not do: API/schema work (`petrik-api`), admin UI (`petrik-admin`).

## Inputs

- Route slug, locale, and the requested content/sections.

## Steps

1. Read `CREATE.md` and the `petrik-web-pages` rules in `scripts/lint.ts`. Done when you know the
   page's rendering mode, component set, chrome/translation files and the lint rules that apply.
2. Choose the page file under `apps/web/src/pages/`: static content gets `export const prerender = true`
   and no `src/lib/api` import; only the dynamic routes listed in `CREATE.md` read the API. Done
   when the route's mode matches that list.
3. Build the page from `PageHero` (or the dynamic page header) and the components listed in
   `CREATE.md`. Reuse existing components before bespoke markup; follow `CREATE.md`'s tokens,
   section and card rules and its golden examples. Done when `bun run lint` passes for the touched
   files and the page uses only `petrik*` tokens.
4. Wire chrome and translations: add the route to `MENUS`/`footerColumns`/`upperLinks` in
   `apps/web/src/lib/site.ts` when it belongs in navigation; add slug pairs to `TRANSLATIONS` and
   strings to `apps/web/src/lib/i18n.ts` when translated. Done when the page is reachable where
   intended and the language switch maps HU ↔ EN pages correctly.
5. Verify: `bun run --cwd apps/web typecheck`, `bun run --cwd apps/web build`, then drive the
   rendered page (desktop + 390 px) using the `verify-petrikhu` skill or browser tools: one `h1`,
   focus states, language switch, no broken `/api/media/...` assets, reduced-motion. If no browser
   run was possible, state that explicitly.

## Output

Files changed, commands run with exit codes, and any check not performed.
