---
name: petrik-web-pages
description: Add or change public pages in apps/web following petrik-create. Use for petrikhu Astro pages, components, styling, static content or page metadata.
---

# Public web pages

`petrik-create` owns page skeleton, shared UI/tokens, components, data API, routes, SEO and a11y
baseline; `bun run lint` enforces machine rules (`scripts/lint.ts`) per workspace via Turbo;
`AGENTS.md` owns workspace boundaries. Read all; no duplicates. Not: API/schema (`petrik-api`), admin
UI (`petrik-admin`). No code comments.

## Steps

1. Read `.agents/skills/petrik-create/SKILL.md`, `scripts/lint.ts`, shared primitives
   `packages/ui/src/`, shared schemas/types `packages/contracts/src/`. Done when you know rendering
   mode, component set, shared primitives, chrome/translations, lint rules.
2. File under `apps/web/src/pages/`: static content `prerender = true` and no `src/lib/api` import;
   only dynamic routes/endpoints listed in `petrik-create` read API. Done when mode matches.
3. Build from `PageHero` (wraps shared `PageHeader` from `@petrikhu/ui`) + existing components;
   reuse shared `Button`/`Badge`/`Input`/`Panel` and Astro components before bespoke; follow tokens
   in `packages/ui/src/theme.css`, section/card rules, golden examples. No duplicate primitive/token/
   schema or raw hex. Done when lint passes touched files.
4. Register navigable links in `MENUS`/`footerColumns`/`upperLinks` (`apps/web/src/lib/site.ts`);
   pairs/strings `TRANSLATIONS`/`i18n.ts` (`apps/web/src/lib/i18n.ts`) when translated. Shared assets
   only `packages/assets/public` (sync via `bun run --cwd packages/assets sync`; app dev/build runs
   it); never edit generated `apps/web/public` copies. Done when reachable and HU ↔ EN maps.
5. Tests + gates: add/update `apps/web/tests/` for pure helpers/i18n/format; run
   `bun run --cwd apps/web lint`, `test`, `typecheck`, `build`; drive desktop + 390 px via
   `verify-petrikhu`/browser (one `h1`, focus, language switch, `/api/media/...`, reduced motion);
   then `bun run verify --docker`. State if no browser run possible.

## Output

Files changed, commands with exit codes, checks not performed.
