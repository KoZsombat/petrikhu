# CREATE.md — public site reference

How the Astro public site in `apps/web` is put together. The workflow lives in the
`.agents/skills/petrik-web-pages/SKILL.md` skill; mechanical rules are enforced by `bun run lint`
(see `scripts/lint.ts`) so this file only keeps the reference you cannot infer from code.

- **Use the skill** before adding or changing a page.
- **Lint enforces:** `petrik*` tokens only (no raw hex outside `theme.css`/`Hero.astro`), only
  `bg-petrikcream`/`bg-petrikbg` on `<section>` (hero exempt), no vertical padding on sections,
  card panels `rounded-xl border border-petrikline bg-petrikcard`, import boundaries, no `any`.
- If you change a rule, change the lint rule in the same diff; do not add prose rules here.

## Tokens (`apps/web/src/styles/theme.css`)

| Token | Value | Use |
| --- | --- | --- |
| `petrikbg` | `#F7F4EC` | landing band background |
| `petrikcream` | `#FBFAF6` | default body/header background |
| `petrikcard` | `#FFFFFF` | cards, panels |
| `petrikink` | `#16211D` | main text, dark bands, footer |
| `petriksoft` | `#48524B` | secondary text |
| `petrikfaint` | `#5F675F` | tertiary text, labels (AA contrast) |
| `petrikaccent` | `#2B8272` | primary green |
| `petrikaccentdark` | `#1D5D51` | hover, links, eyebrows |
| `petriktint` | `#EEF4EA` | tinted backgrounds |
| `petrikpale` | `#85C1B6` | decorative pale band |
| `petriklight` | `#B1D258` | highlight accent |
| `petrikline` | `rgba(22,33,29,.14)` | visible borders |
| `petriklinesoft` | `rgba(22,33,29,.08)` | card borders/dividers |

Fonts: `font-display` (Newsreader) headings, `font-body` (Archivo) everything else; eyebrow
utility `petrik-eyebrow`. Container width: `Container` (1240 px). Global section rhythm lives in
`apps/web/src/styles/globals.css`.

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

`Layout` props: `locale`, `title?`, `description?`, `noindex?`, `canonicalPath?`, `jsonLd?`.
One `h1` per page (from `PageHero`, `DocumentLibrary`, or the article/first-block header); start
other headings at `h2`. Links are real `<a href>`, buttons `<button type="button">`, images get
`alt` (decorative `alt=""`), icons `aria-hidden="true"`.

Register routes in `MENUS` / `footerColumns` / `upperLinks` in `src/lib/site.ts`; translated slug
pairs go in `TRANSLATIONS` in `src/lib/i18n.ts`. Static translations exist only for
`bemutatkozas ↔ about-us`, `nyolcadikos ↔ admissions`, `elerhetoseg ↔ contact`. Chrome strings
come from `i18n.ts`; page bodies of untranslated pages stay Hungarian.

Dynamic (`prerender = false`) pages: `/`, `/hirek`, `/hirek/[slug]`, `/tanari-kar`, `/kereses`,
`/dokumentumtar`, `/bemutatkozas`, `/en`, `/en/about-us`, and the category pages
(`/esti-munkarend`, `/agazati-alapvizsga`, `/mellek-szakkepesites`, `/versenyeredmeny`) which use
`CategoryNewsPage`. Everything else is `prerender = true` and must not import `lib/api`.

## Components (`apps/web/src/components`)

- **Frame:** `layout/UpperHeader`, `SiteHeader`, `SiteFooter`, `LanguageSwitch`, `Logo`, `icons.tsx`.
- **Structure:** `ui/Container`, `Section`, `SectionHeading`, `PageHero`, `EmptyState`.
- **Content blocks:** `RichTextSection`, `Prose`, `FeatureSection`, `Callout`, `CardGrid`,
  `StatGrid`, `Timeline`, `FactList`, `CheckList`, `LinkList`, `LogoGrid`, `DataTable`,
  `DocumentLibrary`, `Accordion`, `DocumentGrid`, `InPageNav`, `StatCards`, `HistoryRail`,
  `AwardsShowcase`, `FurtherReading`, `VideoGrid`, `VideoEmbed`, `CtaBand`, `ButtonLink`,
  `DateTag`, `SearchBox`, `CategoryNewsPage`.
- **News:** `NewsCard`, `NewsRow`, `NewsRows`, `Pagination`, `PostContent`; map with `toNewsRow`
  (`src/lib/news.ts`).
- **Teachers:** `teachers/TeacherCard`, `teachers/TeacherGrid`.
- **Home:** `home/Hero`, `LatestNews`, `Programmes`, `Reasons`, `Projects`, `Introduction`,
  `Partners`; strings under `home.*` in `i18n.ts`.

Read the component file for exact props. Golden examples: `pages/nyolcadikos.astro` (static page),
`components/ui/CardGrid.astro` (cards), `pages/hirek/[slug].astro` (article), `pages/index.astro`
(home).

## Data API (`src/lib/api.ts`, server-side only)

```ts
getPosts({ limit?, offset?, category?, q? }) // → { posts, total }
getPost(slug)                                 // → Post | null
getTeachers()                                 // → Teacher[]
getDocuments()                                // → { categories: LibraryCategory[] }
getPostCategories()                           // → PostCategory[]
getStats()                                    // → SiteStats | null
```

Media URLs are root-relative `/api/media/{id}` (proxied on both public and admin origins). Site
assets live in `apps/web/public` (`img/`, `fonts/`, `media/` legacy docs, favicons); use
`/img/...` for site assets. Legacy static pages linking to old `/media/...` degrade gracefully.

## What not to do

- No generic page renderer/JSON block schema; pages are explicit Astro files.
- No second styling system, no raw colours, no `rounded-lg` card panels, no `py-*` on sections.
- No API calls from static pages or the browser; data comes from the server-side `src/lib/api.ts`.
