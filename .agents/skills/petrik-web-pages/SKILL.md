---
name: petrik-web-pages
description: Add or change public pages in apps/web following CREATE.md. Use for petrikhu Astro pages, components, styling, static content or page metadata.
---

# Public web pages

`CREATE.md` owns page skeleton, tokens, components, data API and accessibility baseline; `bun run
lint` enforces machine rules (`scripts/lint.ts`). Read both; do not duplicate. Not: API/schema
(`petrik-api`), admin UI (`petrik-admin`).

## Inputs

- Route slug, locale, requested content/sections.

## Steps

1. Read `CREATE.md` + `petrik-web-pages` rules in `scripts/lint.ts`. Done when you know rendering
   mode, component set, chrome/translation files, lint rules.
2. File under `apps/web/src/pages/`: static content gets `prerender = true` and no `src/lib/api`
   import; only CREATE's dynamic routes read API. Done when mode matches list.
3. Build from `PageHero` (or dynamic header) + CREATE components; reuse before bespoke; follow
   CREATE tokens, section/card rules, golden examples. Done when lint passes touched files and only
   `petrik*` tokens used.
4. Chrome: route to `MENUS`/`footerColumns`/`upperLinks` (`apps/web/src/lib/site.ts`) when navigable;
   slug pairs `TRANSLATIONS` + strings `apps/web/src/lib/i18n.ts` when translated. Done when reachable
   and switch maps HU ↔ EN.
5. Verify `bun run --cwd apps/web typecheck`, `build`; drive page desktop + 390 px via
   `verify-petrikhu`/browser (one `h1`, focus, language switch, working `/api/media/...`,
   reduced-motion); state if no browser run possible.

## Output

Files changed, commands with exit codes, checks not performed.
