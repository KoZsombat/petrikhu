# TODOs — remaining audited issues

2026-12-18 re-audit; fixed items in git history. Pick one, add test/gate, remove row when verified.
Gates: `AGENTS.md`; replay proofs: `docs/mistakes.md`.

## P1 — next up (security/data/SEO correctness)

- **URL fields accept arbitrary schemes** (`apps/api/src/types/docTypes.ts` `file`,
  `postTypes.ts` `image`/`gallery`, `teacherTypes.ts` `photo`/`email`; rendered
  `apps/web/src/components/ui/DocumentLibrary.astro`, `pages/hirek/[slug].astro`,
  `apps/admin/src/pages/DocumentsPage.tsx`): only root-relative `/api/media/...`/`/media/...` or
  `https://`; normalize at render; unit tests.
- **Seed bypasses sanitizer/upload checks** (`apps/api/src/db/seed.ts` raw `contentHtml`;
  `seed-media.ts` arbitrary legacy MIME except empty/`text/html`, stores bytes; `seed-galleries.ts`
  rewrites HTML; scrape trusts legacy `src`): `sanitizePostHtml` seeded HTML/gallery; MIME allowlist +
  `contentMatchesMime`; non-raster media `Content-Disposition: attachment`/CSP.
- **OpenAPI/Swagger unauthenticated** (`apps/api/src/index.ts` `/openapi.json`, `/docs`): admin
  session gate or disable prod; tighten API CSP (`unsafe-inline` + `cdn.jsdelivr.net` global) if
  removed; verify Launchpad never publishes `api:3001`.
- **Missing local documents + legacy origin links**
  (`apps/web/src/pages/kozossegi-szolgalat.astro:28,43-47`, `adatvedelem.astro:13-14` (9 files),
  `kollegiumi-lehetosegek.astro:17`, `nyolcadikos.astro:22`, `pages/en/admissions.astro:22`,
  `keszossegi...` list): 11 `/media/wp-content/uploads/...` files absent from `apps/web/public`;
  others hardcode `https://petrik.hu/wp-content/...`. Migrate to public media or media table,
  root-relative URLs, decide legacy 301s.
- **Legacy emoji slugs wrong in canonical/sitemap/RSS** (`apps/web/src/lib/news.ts`,
  `pages/sitemap.xml.ts`, `pages/rss.xml.ts`, `pages/hirek/[slug].astro` emit DB `slug` literal
  `%f0...`; API lookup accepts decoded paths): normalize 7 seeded slugs via seed/migration + redirects;
  verify links/canonical/sitemap/RSS.
- **TRUST_PROXY/proxy-header hygiene**: admin nginx passes client `CF-Connecting-IP` +
  `$http_x_forwarded_proto`; web proxy forwards client headers; `clientKey` trusts first
  `cf-connecting-ip`/`x-forwarded-for`. Define one trusted ingress overwriting them (or keep
  `TRUST_PROXY=false`); verify panel Traefik + stack `tunnel`; confirm Cloudflare Access on admin +
  strong/unique password.
- **Public sign-up blocked only by exact path** (`apps/api/src/index.ts` middleware
  `/api/auth/sign-up/email`): test trailing-slash/encoded; move disable into better-auth config/hooks
  if supported; integration test `/api/auth/*` CSRF + sign-up block.
- **Public heavy reads unthrottled** (`/api/media/:id` Postgres blobs; `/api/posts` `ilike %q%`;
  `/api/stats` Filc on cache expiry): cheap caching/limits without throttling legit traffic; verify
  under load.
- **Upload size bypass & office sniffing**: early `Content-Length` check skipped when proxy
  strips header (chunked/missing CL); `parseBody()` buffers full bodies; web origin no 26m cap.
  Enforce streaming/size limit both proxies + API; validate ZIP/OLE structure for office MIME; test
  oversized/chunked uploads.

## P2 — SEO and content

- **Pagination/category/query soft-404s + duplicate indexable URLs**
  (`apps/web/src/pages/hirek/index.astro:13,24-31,57-66`,
  `apps/web/src/components/ui/CategoryNewsPage.astro:19-22,51-64`, category pages `esti-munkarend`,
  `agazati-alapvizsga`, `mellek-szakkepesites`, `versenyeredmeny`): out-of-range `?oldal=`, unknown
  `?kategoria=`, zero-result pages return 200 empty self-canonical indexable pages; shared
  title/description across paginated/filtered URLs. Validate page range (redirect/404), category list,
  canonicalize/noindex filtered/empty views, unique metadata. `extraCategories` secondary-only
  categories missing from `postCategories` filter lists (seed vs `seed-legacy-categories.ts`).
- **BreadcrumbList missing `item` for href-less intermediate crumbs**
  (`apps/web/src/lib/seo.ts:112-117`, pages incl. `allas`, `ebed`, `egeszsegugy`, `erettsegi-vizsga`,
  `in-memoriam`, `kollegiumi-lehetosegek`, `orokos-okoiskola`, `projekt`, `languagecert-vizsgak`,
  `szakmai-vizsga`, `kozoktatas`, `kozossegi-szolgalat`, `nyari-gyakorlatok`, `nyolcadikos`,
  `technikusi-kepzesek`, `en/admissions`, `en/contact`): real URL for non-last crumbs or omit from
  visible + JSON-LD.
- **SearchAction points to noindex/robots-disallowed `/kereses`** (`lib/seo.ts:74-81`,
  `pages/kereses.astro:18`, `pages/robots.txt.ts:9`): remove action or allow/index search; remove
  `Disallow: /kereses` so noindex honored; consider pagination (silently caps 50).
- **Weak/duplicate titles and descriptions**: `/szakmai-vizsga` generic title/description/H1; thin
  descriptions (`in-memoriam`, `egeszsegugy`, `erettsegi-vizsga`, `technikusi-kepzesek`, `allas`,
  `nyari-gyakorlatok`, `orokos-okoiskola`, `projekt`, `elerhetoseg`, `en/contact`); shared
  `/hirek`/category titles; empty-excerpt article falls back to global description; duplicate seeded
  titles/excerpts; typo “Kúltúra”.
- **EN pages mix Hungarian** (`pages/en/admissions.astro` Hungarian dates + article links,
  `pages/en/index.astro` Hungarian news via `LatestNews`, `lib/site.ts` EN menu links to
  Hungarian-only routes): translate/disable untranslated, `lang="hu"` fragments, decide EN scope.
- **Category pages can render empty indexable pages** (`CategoryNewsPage.astro` always 200):
  404/noindex/remove from sitemap when empty; verify seeded `mellek-szakkepesites`/`versenyeredmeny`.
- **404 handling/metadata**: `apps/web/server.mjs` fallback minimal HTML (no lang/viewport/robots/
  chrome); `404.astro`/`hirek/[slug].astro` hardcode `locale="hu"`, Layout still emits
  canonical/hreflang on 404. Verify live unknown paths Astro 404; suppress canonical/hreflang on
  noindex/404; add `Disallow: /api/` or decide crawl policy.
- **Legacy/static news snapshots** (13 static pages hardcode `NewsRows`, 90 links, 16 duplicate
  slugs; legacy `/hirek/<old-slug>` links 404): curate or drive from API; fix stale dates/titles.
- **Sitemap allow-all glob** (`pages/sitemap.xml.ts:21-27`) includes future noindex pages unless
  manually excluded; explicit inclusion or filter noindex routes.
- **Production origin/content verification**: `PUBLIC_SITE_URL` == `SITE_ORIGIN` build/runtime;
  Rich Results/Schema validator samples; category pages + live sitemap/RSS/robots; 449 seeded posts
  lack images (OG fallback hero).

## P2 — accessibility

- **Editor/gallery alt authoring missing** (`gallery-extension.ts` `alt: ""`;
  `RichTextEditor.tsx` inserts `${src}` only; `MediaPickerDialog`/`ImageField.tsx` no alt): add alt
  input to media picker/image insert, persist image/gallery nodes, render authored alt. (Public
  gallery links have aria-labels; covers use post title.)
- **Heading skips h2** (`NewsRow.astro` h3, `TeacherCard.astro` h3, `CardGrid.astro` h3 on pages
  without section heading: `/hirek`, `/kereses`, `/allas`, `/ebed`, `/tanari-kar`, `/nyolcadikos`,
  `/en/admissions`): add section/visually hidden h2.
- **`<dl>` order** (`home/Hero.astro`, `home/Introduction.astro`, `ui/StatCards.astro`,
  `ui/StatGrid.astro`: `<dd>` before `<dt>`): `<dt>` first, visual via CSS.
- **Admin i18n leaks/DOM mutation** (`apps/admin/src/lib/i18n.tsx`: dynamic EN strings don't
  reverse; DOM translation rewrites DB/editor text; `data-no-translate` unused; image size hint
  10/25MB mismatch; “Ugrás a tartalomra”, “Kép/Dokumentum keresése”, dynamic “Törlés: …” and Zod
  messages unlocalized): open after partial a11y pass.
- **Admin UX/a11y leftovers**: permission catalog failure leaves `PermissionPicker` spinner;
  `PostsPage` stuck loading/error + missing role alert/aria on some fields; Teachers/Documents silent
  field errors; `MediaPickerDialog` upload/delete refresh after close uses stale query; Dashboard
  error lacks role alert; icon-only buttons use `title` not `aria-label`; role selector shown to
  managers without `users.permissions`, password reset for seeded admin shown to others; route-level
  permission guards/Dashboard card filtering; `LanguageSwitch` aria-pressed; low-contrast focus
  rings/selects; unused `ui.ts buttonDanger`, `auth-ui clearError`.
- **Remaining public a11y polish**: search visible label/submit button; repeated “Részletek →”
  names; new-tab indication; duplicate nav landmarks (`UpperHeader`, footer); mobile menu label toggle
  on open; `.petrik-prose img` 340px crop; admin tables at 200% zoom/high contrast; YouTube
  captions/transcripts + consent (one `youtube.com`, others `youtube-nocookie.com`); hero text
  contrast worst-case pixels; axe/Lighthouse on real articles/search/contact.

## P2 — performance

- **Hidden mobile hero canvas animates** (`home/Hero.astro` rAF starts on intersection regardless
  of `xl` visibility): gate on `matchMedia("(min-width:1280px)")`/visibility; mobile INP/battery.
- **SSR sequential fetch/no cache** (`pages/index.astro`/`pages/en/index.astro` await `getPosts`
  then `getStats`; `lib/api.ts` bare fetch; `server.mjs` no HTML cache): `Promise.all`/short cache,
  measure TTFB; about pages SSR only stats.
- **Fonts + static caching** (`Layout.astro` no preload Archivo/Newsreader; `server.mjs` no long
  cache `/fonts/`, `/img/`, `/media/`): preload latin faces + metric fallback; cache headers; verify
  admin nginx caching/headers live (nginx syntax not run locally — no binary).
- **Admin bundle** 945 kB minified warning: dynamic imports/code-splitting.

## P3 — code quality, testing, ops

- **Shared Zod contracts admin/API**: limits aligned manually (500 now); permissions `.max(100)`
  drift; consider shared schema package/generation.
- **No integration harness**: `bun test` pure libs/middleware only; add DB-backed tests for
  auth/permissions, post workflow, media upload/protected docs, seed marker; mutation tests on changed
  code; consider TLA+/Lean for workflow/permission state machine.
- **Live proof pending**: `bun run smoke` and browser Lighthouse/manual a11y not executed against a
  stack; `verify-petrikhu` end-to-end proof needed; nginx syntax check in container/CI; prod header/
  cache smoke.
- **Seed residual edges**: swallowed `seedLegacyCategories` failures still mark done (never
  retry); existing DB upgrade with no seed files gets no backfills/no marker; concurrent boots race
  before marker; document behavior and decide retry/lock policy.
- **Route/admin leftovers**: `GET /api/admin/posts` unbounded (pagination/status filter; dashboard
  needs pending only); media delete no content-reference check
  (`posts.image/gallery/contentHtml`, `documents.file`, `teachers.photo`) -> 409; `filc.ts` outage can
  block 4s/request or serve stale + throttle; category slug conflict 500 instead of 409; search
  `%`/`_` wildcard handling; malformed JSON status mapping.
- **Docs/state sync**: `docs/feature-map.md synced-at` after commit (warns on uncommitted mapped
  edits by design); commit working tree; keep `todos.md`/`docs/mistakes.md` current; add
  `ADMIN_ORIGIN` to `.env.example` documentation (cannot edit template blindly here); update
  `.env.prod.example` if needed.
- **Ops follow-ups**: production publishes only `web`/`admin`, `api`/`db` internal; Cloudflare
  Access + unique admin password; seed snapshot availability; legacy category/content QA; dependency
  audit (`bun audit`/lockfile); embedded video privacy decision.
