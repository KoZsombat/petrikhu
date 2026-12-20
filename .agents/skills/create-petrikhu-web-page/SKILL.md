---
name: create-petrikhu-web-page
description: Create or change Astro pages and components in apps/web following the petrikhu page contract. Use for new pages, existing pages, sections, styling, routes, SEO, accessibility and shared @petrikhu/ui usage.
---

# Creating and changing public pages in apps/web

Read `AGENTS.md`, this skill, `apps/web/src/layouts`, existing `apps/web/src/components`,
`scripts/lint.ts`, and the shared package files below. Not: API/schema (`edit-petrikhu-api`), admin
UI (`edit-petrikhu-admin`). No code comments, `any`, `TODO`/`FIXME`/`HACK`.

## Before writing

1. Read `apps/web/src/layouts/Layout.astro`, nearby pages/components,
   `apps/web/src/lib/{site,i18n,api,seo,news}.ts`, `scripts/lint.ts`, shared primitives in
   `packages/ui/src/components` + exports `packages/ui/src/index.ts`, tokens/fonts in
   `packages/ui/src/theme.css`, shared schemas/types in `packages/contracts/src`. Done when you know
   rendering mode, component set, reusable primitive/component, chrome/translations, lint rules and
   files for routes/data.
2. Decide static vs DB page (see routes below). Static pages: `export const prerender = true` and
   never import `src/lib/api`. Dynamic pages/endpoints are listed; don't invent a generic renderer.
3. For existing pages/components: edit the owning file under `apps/web/src/pages`/`components`;
   keep its static/dynamic mode and reuse existing patterns/components (`PageHero` wraps shared
   `PageHeader` from `@petrikhu/ui`; shared `Button`/`Badge`/`Input`/`Panel`). Add/update
   `apps/web/tests` when pure helpers/i18n/format change.

## Page anatomy

```astro
---
import Layout from "../../layouts/Layout.astro";
import PageHero from "../../components/ui/PageHero.astro";
import RichTextSection from "../../components/ui/RichTextSection.astro";

export const prerender = true;
---
<Layout locale="hu" title="Page title" description="One-sentence summary." canonicalPath="/slug">
  <PageHero
    breadcrumb={[{ label: "Kezdőlap", href: "/" }, { label: "Page title" }]}
    title="Page title"
    intro="Optional lead."
  />
  <RichTextSection html={"<p>Body copy…</p>"} />
</Layout>
```

`Layout` props: `locale`, `title?`, `description?`, `noindex?`, `canonicalPath?`, `jsonLd?`. One `h1`
per page (`PageHero`, `DocumentLibrary`, article/first-block header); other headings start `h2`. Use
real `<a href>`/`<button type="button">`, images with `alt` (decorative `""`), icons
`aria-hidden="true"`, skip link/`main#main`, keyboard nav, reduced-motion support.

## Tokens and styling (`packages/ui/src/theme.css`)

Public tokens: `petrikbg`, `petrikcream`, `petrikcard`, `petrikink`, `petriksoft`, `petrikfaint`,
`petrikaccent`, `petrikaccentdark`, `petriktint`, `petrikpale`, `petriklight`, `petrikline`,
`petriklinesoft` (`petrikfaint` `#66706E` is AA tertiary text), neutral surfaces (`petrikink`
`#16211d`, `petrikbg` `#f2f4f3`, `petrikcream`/`petrikcard` `#ffffff`, `petriktint` `#e2f1ed`). Shared theme also owns
admin palette tokens (`cream` `#f2f4f3`, `surface` `#ffffff`, `tint` `#e2f1ed`) and `@font-face`;
apps import `@petrikhu/ui/theme.css` (`@source` covers `packages/ui/src`). Raw hex only
`packages/ui/src/theme.css` + lint-exempt `Hero.astro`/`Layout.astro`.
Sections use only `bg-petrikcream|bg-petrikbg` (hero exempt), no `py-*` section padding (rhythm in
`apps/web/src/styles/globals.css`); public cards/panels/rows/hero bands/dropdowns are borderless tonal
blocks defaulting to neutral `bg-petrikbg`/`bg-petrikcard` (`rounded-2xl` / `rounded-3xl`), with dark
`bg-petrikink` anchors; reserve `bg-petriktint` mint for small accents, selected/hover states and one
motif section instead of repeated rows/cards; buttons/chips/badges use `rounded-full`. `font-display`
is Archivo from `packages/ui/src/theme.css` for admin and web alike; `font-body` is Archivo.
`petrik-eyebrow` is a sentence-case muted label, not uppercase; prefer a heading without an eyebrow.
No `border-*` decorative classes, `shadow-*`, glow, `backdrop-blur`, gradients, decorative reveal
animations or hover lift/scale on public UI; focus-visible outlines stay. The landing `Hero` may use
the school-connected constellation canvas (flat strokes, reduced-motion static, no glow/shadow).
One dark
ink anchor block per page is encouraged. Container `Container` (`max-w-7xl`). No arbitrary pixel
utilities in Tailwind (`text-[13px]`, `max-w-[1240px]`, etc.); use the standard scale (`text-sm`,
`max-w-7xl`, `size-5`) or relative units. Prose/globals live in `apps/web/src/styles/globals.css`.

## Shared React primitives (`@petrikhu/ui`)

Canonical components in `packages/ui/src/components/` (`Badge`, `Button`, `Dialog`, `Field`/
`FieldError`, `FormError`, `Input`, `PageHeader`, `Panel`, `Select`, `Textarea`) + `cn` in
`packages/ui/src/lib/cn.ts`, exported `packages/ui/src/index.ts`. Both admin and Astro import
`@petrikhu/ui`; never copy a primitive into `apps/web`. Astro wrappers compose them: `PageHero` wraps
`PageHeader` (plus breadcrumb JSON-LD), `CtaBand`/`FeatureSection` use `Button`, `AwardsShowcase`/
`DocumentGrid` use `Badge`, `Programmes`/`StatCards` use `Panel`, `DocumentLibrary`/`SearchBox` use
`Input`, `[slug].astro` uses `Badge`. Add a new shared primitive once in `packages/ui` + export +
test (`packages/ui/tests`); admin app recipes stay `apps/admin/src/lib/ui.ts`. To use a new shared
asset (font/favicon/logo/placeholder), edit only `packages/assets/public`; app dev/build syncs to
`apps/web/public` + `apps/admin/public` (or `bun run --cwd packages/assets sync`); never edit
generated copies. Web-only images (`img/hero*`, `img/partners/`, legacy `media/`) stay
`apps/web/public`.

## Routes, links, SEO, translations

- Register navigable pages in `MENUS`/`footerColumns`/`upperLinks` (`apps/web/src/lib/site.ts`) and
  slug pairs/strings in `TRANSLATIONS`/`i18n.ts` (`apps/web/src/lib/i18n.ts`). Static translations
  only `bemutatkozas ↔ about-us`, `nyolcadikos ↔ admissions`, `elerhetoseg ↔ contact`; chrome strings
  from `i18n.ts`; untranslated bodies stay Hungarian. EN routes live under `/en/*`.
- Dynamic (`prerender = false`) pages: `/`, `/hirek`, `/hirek/[slug]`, `/tanari-kar`, `/kereses`,
  `/dokumentumtar`, `/bemutatkozas`, `/en`, `/en/about-us`, and category pages (`/esti-munkarend`,
  `/agazati-alapvizsga`, `/mellek-szakkepesites`, `/versenyeredmeny`) via `CategoryNewsPage`.
  Dynamic endpoints: `sitemap.xml.ts`, `rss.xml.ts`, `robots.txt.ts`. All other pages
  `prerender = true`, no `src/lib/api`.
- SEO: use `Layout` metadata/canonical/OG/JSON-LD helpers in `src/lib/seo.ts`; ensure the page is
  reachable from menu/sitemap; check `robots.txt`/sitemap/RSS for SEO changes.

## Components (`apps/web/src/components`)

- Frame: `layout/UpperHeader`, `SiteHeader`, `SiteFooter`, `LanguageSwitch`, `Logo`; `icons.tsx`.
- Structure: `ui/Container`, `Section`, `SectionHeading`, `PageHero`, `EmptyState`.
- Content: `RichTextSection`, `Prose`, `FeatureSection`, `Callout`, `CardGrid`, `StatGrid`,
  `Timeline`, `FactList`, `CheckList`, `LinkList`, `LogoGrid`, `DataTable`, `DocumentLibrary`,
  `Accordion`, `DocumentGrid`, `InPageNav`, `StatCards`, `HistoryRail`, `AwardsShowcase`,
  `FurtherReading`, `VideoGrid`, `VideoEmbed`, `CtaBand`, `DateTag`, `SearchBox`,
  `CategoryNewsPage`.
- News: `NewsCard`, `NewsRow`, `NewsRows`, `Pagination`, `PostContent`; `toNewsRow` in
  `src/lib/news.ts`. Teachers: `teachers/TeacherCard`, `teachers/TeacherGrid`. Home: `home/Hero`,
  `LatestNews`, `Programmes`, `Reasons`, `Projects`, `Introduction`, `Partners` (strings `home.*`
  in `i18n.ts`).

Exact props: read the component. Golden examples: `pages/nyolcadikos.astro`,
`components/ui/CardGrid.astro`, `pages/hirek/[slug].astro`, `pages/index.astro`. Reuse before bespoke.

## Data (`apps/web/src/lib/api.ts`, server-side only)

Functions: `getPosts({ limit?, offset?, category?, q? })`, `getPost(slug)`, `getTeachers()`,
`getDocuments()`, `getPostCategories()`, `getStats()`; return types come from `@petrikhu/contracts`.
Media URLs are root-relative `/api/media/{id}` (both origins proxy `/api/*`). Legacy `/media/...`
links degrade gracefully. Never call the API from browser or static pages.

## Verify and finish

- Static page change: `bun run verify` + browser desktop/390 px. New page/content: this skill;
  add/update tests in `apps/web/tests` for pure logic/i18n/format changes.
- Run `bun run --cwd apps/web lint`, `test`, `typecheck`, `build`; drive desktop + 390 px via
  `verify-petrikhu-live-stack`/browser (one `h1`, focus, language switch, `/api/media/...`, reduced
  motion); then root `bun run verify --docker`. State if no browser run was possible.
- Update `docs/feature-map.md` for user-facing features + local gitignored `todos.md` when finding/
  fixing issues. Report files changed, commands with exit codes, checks not performed.

## What not to do

No generic page renderer/JSON block schema or page builder — explicit Astro files only; no API calls
from static pages/browser; no second styling system or duplicate primitive/token/schema/asset copy;
no cross-app imports; no raw colours/new fonts outside shared theme; no comments/`TODO`/`any`.
