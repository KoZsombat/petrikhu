---
name: audit-petrikhu-a11y-seo
description: Audit petrikhu accessibility and SEO for Astro web pages and React admin. Use for headings, keyboard/focus, contrast, alt text, metadata, canonical, JSON-LD, sitemap/RSS/robots/404.
---

# Auditing petrikhu accessibility and SEO

Read-only combined audit for `apps/web` (Astro) and `apps/admin` (React). Use global `accessibility`
and `seo-audit` skills for deeper methods; this skill adds repo paths/rules. No live/shared load
probing; never read `.env` values. No code comments.

## Steps

1. Read `AGENTS.md` (Frontend + Hard rules), `README.md`, `.agents/skills/create-petrikhu-web-page/
   SKILL.md`, `apps/web/src/layouts/Layout.astro`, `apps/web/src/components/`,
   `apps/web/src/lib/{seo,site,i18n,news}.ts`, `apps/web/src/pages/` (`sitemap.xml.ts`,
   `rss.xml.ts`, `robots.txt.ts`, 404/dynamic pages), `apps/admin/src/pages/`,
   `apps/admin/src/components/`, `apps/admin/src/lib/i18n.tsx`, `packages/ui/src/`.
2. Accessibility checklist (source + rendered):
   - one `h1` per page; heading levels ordered (no skipped h2); skip link + `main#main`; keyboard nav
     (`<details>/<summary>`); real links/buttons; visible focus rings; dialogs focus trap/restore +
     Escape; `MediaPickerDialog` keyboard/named delete/race guard.
   - forms labels/`aria-invalid`/`aria-describedby`, field errors `role="alert"`, form errors role
     alert, success `role="status" aria-live="polite"`; `LanguageSwitch` aria-pressed; icon-only
     buttons `aria-label` (not title only); duplicate navigation landmarks.
   - alt text (decorative `""`, gallery covers/post titles); YouTube consent/captions; reduced motion
     (media query); contrast (`petrikfaint` `#5F675F` AA tertiary); no low-contrast focus/select;
     mobile/390 px and desktop; admin tables at 200% zoom/high contrast; `.petrik-prose` images;
     mobile menu label; search visible label/submit.
3. SEO checklist (source + smoke/browser):
   - `Layout` props (`locale`, `title`, `description`, `noindex`, `canonicalPath`, `jsonLd`);
     unique titles/descriptions, empty-excerpt fallback, breadcrumb JSON-LD `item` on non-last crumbs;
     hreflang/x-default + `/en/*` translations/no Hungarian leaks; canonical vs noindex/404;
     `PUBLIC_SITE_URL`/`SITE_ORIGIN` match.
   - `/sitemap.xml` (noindex/filter allow-list, category pages), `/rss.xml`, `/robots.txt`
     (sitemap link, `/kereses`/`/api/` policy), 404 status + metadata, SearchAction target,
     live article/category/search pages, Rich Results/Schema samples.
4. Evidence: `bun run smoke`/`verify-petrikhu-live-stack` local stack; browser desktop + 390 px
   (DevTools MCP snapshot/lighthouse/axe when available); unit tests in `apps/web/tests/`,
   `apps/admin/tests/`, `packages/ui/tests/` for pure helpers; `bun run --cwd apps/web lint` /
   `bun run lint`; state what was not run. Record findings by severity with `file:line`, concrete
   user/input, smallest fix and test; verified/not-verified lists.
5. If asked to fix: smallest change + tests + lint + typecheck + build + `bun run verify --docker`;
   update `docs/feature-map.md` + local gitignored `todos.md`/skills when rules change.

## Output

Accessibility + SEO findings by severity with evidence, verified/not-verified checks, next fixes.
