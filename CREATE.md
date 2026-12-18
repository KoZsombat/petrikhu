# CREATE.md — public site reference

How the Astro public site in `apps/web` is put together. Workflow:
`.agents/skills/petrik-web-pages/SKILL.md`; lint rules are enforced by `bun run lint`
(`scripts/lint.ts`, `AGENTS.md` Gates) — change the lint rule in the same diff as any rule change,
never add prose rules.

## Tokens (`apps/web/src/styles/theme.css`)

Token names, values and uses live in `theme.css`: `petrikbg`, `petrikcream`, `petrikcard`,
`petrikink`, `petriksoft`, `petrikfaint`, `petrikaccent`, `petrikaccentdark`, `petriktint`,
`petrikpale`, `petriklight`, `petrikline`, `petriklinesoft` (`petrikfaint` `#5F675F` is AA tertiary
text). Raw hex only in `theme.css`/`Hero.astro`; sections use only `bg-petrikcream|bg-petrikbg` (hero
exempt), no vertical padding; cards `rounded-xl border border-petrikline bg-petrikcard`. Fonts:
`font-display` (Newsreader) headings, `font-body` (Archivo) else; eyebrow `petrik-eyebrow`;
container `Container` (1240 px); section rhythm in `globals.css`.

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
per page (`PageHero`, `DocumentLibrary`, article/first-block header); other headings start `h2`. Real
`<a href>` links, `<button type="button">`, images with `alt` (decorative `""`), icons
`aria-hidden="true"`.

Routes: `MENUS`/`footerColumns`/`upperLinks` in `src/lib/site.ts`; slug pairs in `TRANSLATIONS`
(`src/lib/i18n.ts`). Static translations only `bemutatkozas ↔ about-us`, `nyolcadikos ↔ admissions`,
`elerhetoseg ↔ contact`; chrome strings from `i18n.ts`; untranslated bodies stay Hungarian. Dynamic
(`prerender = false`) pages: `/`, `/hirek`, `/hirek/[slug]`, `/tanari-kar`, `/kereses`,
`/dokumentumtar`, `/bemutatkozas`, `/en`, `/en/about-us`, and category pages (`/esti-munkarend`,
`/agazati-alapvizsga`, `/mellek-szakkepesites`, `/versenyeredmeny`) via `CategoryNewsPage`. All others
`prerender = true` and must not import `lib/api`.

## Components (`apps/web/src/components`)

- **Frame:** `layout/UpperHeader`, `SiteHeader`, `SiteFooter`, `LanguageSwitch`, `Logo`, `icons.tsx`.
- **Structure:** `ui/Container`, `Section`, `SectionHeading`, `PageHero`, `EmptyState`.
- **Content:** `RichTextSection`, `Prose`, `FeatureSection`, `Callout`, `CardGrid`, `StatGrid`,
  `Timeline`, `FactList`, `CheckList`, `LinkList`, `LogoGrid`, `DataTable`, `DocumentLibrary`,
  `Accordion`, `DocumentGrid`, `InPageNav`, `StatCards`, `HistoryRail`, `AwardsShowcase`,
  `FurtherReading`, `VideoGrid`, `VideoEmbed`, `CtaBand`, `ButtonLink`, `DateTag`, `SearchBox`,
  `CategoryNewsPage`.
- **News:** `NewsCard`, `NewsRow`, `NewsRows`, `Pagination`, `PostContent`; `toNewsRow` in
  `src/lib/news.ts`. **Teachers:** `teachers/TeacherCard`, `teachers/TeacherGrid`. **Home:**
  `home/Hero`, `LatestNews`, `Programmes`, `Reasons`, `Projects`, `Introduction`, `Partners`; strings
  `home.*` in `i18n.ts`.

Exact props: read the component. Golden examples: `pages/nyolcadikos.astro`, `components/ui/CardGrid.astro`,
`pages/hirek/[slug].astro`, `pages/index.astro`.

## Data API (`src/lib/api.ts`, server-side only)

`getPosts({ limit?, offset?, category?, q? })`, `getPost(slug)`, `getTeachers()`, `getDocuments()`,
`getPostCategories()`, `getStats()`; return types in `src/lib/api.ts`. Media URLs root-relative
`/api/media/{id}` (proxied on both origins). Site assets in `apps/web/public` (`img/`, `fonts/`,
`media/` legacy docs, favicons); use `/img/...`. Legacy `/media/...` links degrade gracefully.

## What not to do

No generic page renderer/JSON block schema — explicit Astro files only; no API calls from static pages
or browser (server-side `src/lib/api.ts` only); no second styling system (tokens/section/card rules
above).
