# TODOs — remaining audited issues

Status after the pre-production fix pass and re-audit on 2026-12-18. Fixed and gated in this pass
(do not regress without changing the gate): CSRF Origin + JSON/multipart content-type on
`/api/admin/*` & `/api/me/*`, admin-only credentialed CORS/trusted origins (`ADMIN_ORIGIN`),
rate-limit scope, admin nginx upload cap/headers/cache, user permission ceiling/delete/dupe/empty
PUT fixes, workflow predicates + `canEdit` union + update-schema defaults (server + admin mirror)
+ empty-update 400 guards, stored-HTML escaping + empty-body validation in admin, upload MIME
own-property + early size check, protected document write invariant + public file masking, seed
marker (`in_progress` resume / no media false-positive / no-network without seed files), public a11y
baseline (skip link, keyboard nav, table headers, contrast tokens, localized shared components,
dialogs/media picker/form error semantics), feature-map strictness, tests now 34 pass.

Everything below is still open. Pick one item, add a test/gate with the fix, remove the row when
verified. Code comments are banned in app code, tests, scripts, hooks and committed configs by the
`no-comments` lint rule; only shebangs, `.env*.example` doc comments and committed SQL migrations
(`--> statement-breakpoint` directives + two rationale comments) remain. Comment stripping removed
about 24.9 KB across 78 files. `AGENTS.md` was compacted while moving detail to `README.md`,
`CREATE.md`, skills and `docs/`.

## P1 — next up (security/data/SEO correctness)

- [ ] **URL fields accept arbitrary schemes** (`apps/api/src/types/docTypes.ts` `file`,
  `postTypes.ts` `image`/`gallery`, `teacherTypes.ts` `photo`/`email`; rendered in
  `apps/web/src/components/ui/DocumentLibrary.astro`, `pages/hirek/[slug].astro`,
  `apps/admin/src/pages/DocumentsPage.tsx`). Validate root-relative `/api/media/...`/`/media/...`
  or `https://` only; normalize at render; add unit tests.
- [ ] **Seed import bypasses sanitizer/upload checks** (`apps/api/src/db/seed.ts` inserts
  `contentHtml` raw; `seed-media.ts` accepts arbitrary legacy MIME except empty/`text/html` and
  stores bytes; `seed-galleries.ts` rewrites HTML; seed scrape trusts legacy `src`). Run
  `sanitizePostHtml` on seeded HTML/gallery output, enforce the upload MIME allowlist +
  `contentMatchesMime`, serve non-raster media with `Content-Disposition: attachment`/CSP.
- [ ] **OpenAPI/Swagger unauthenticated** (`apps/api/src/index.ts` `/openapi.json`, `/docs`):
  gate behind admin session or disable in production; tighten API CSP (`unsafe-inline` +
  `cdn.jsdelivr.net` currently global) if Swagger is removed; verify Launchpad never publishes
  `api:3001`.
- [ ] **Missing local documents + legacy origin links** (`pages/keszossegi...` see list:
  `apps/web/src/pages/kozossegi-szolgalat.astro:28,43-47`, `adatvedelem.astro:13-14` (9 files),
  `kollegiumi-lehetosegek.astro:17`, `nyolcadikos.astro:22`, `pages/en/admissions.astro:22`):
  11 referenced `/media/wp-content/uploads/...` files do not exist in `apps/web/public`; others
  hardcode `https://petrik.hu/wp-content/...`. Migrate into public media or media table, use
  root-relative URLs, decide legacy 301s.
- [ ] **Legacy emoji slugs still wrong in canonical/sitemap/RSS** (`apps/web/src/lib/news.ts`,
  `pages/sitemap.xml.ts`, `pages/rss.xml.ts`, `pages/hirek/[slug].astro` emit DB `slug` with literal
  `%f0...`; API lookup fallback now accepts decoded paths). Normalize the 7 seeded slugs in a
  seed/migration with redirects; verify links/canonical/sitemap/RSS.
- [ ] **TRUST_PROXY/proxy-header hygiene**: admin nginx passes client `CF-Connecting-IP` and
  `$http_x_forwarded_proto`; web proxy forwards client headers; `clientKey` trusts first
  `cf-connecting-ip`/`x-forwarded-for`. Define one trusted ingress that overwrites those headers
  (or keep `TRUST_PROXY=false`); verify both panel Traefik and stack `tunnel` paths; confirm
  Cloudflare Access policy is attached to admin host and admin password is strong/unique.
- [ ] **Public sign-up blocked only by exact path** (`index.ts` middleware for
  `/api/auth/sign-up/email`): test trailing-slash/encoded variants; move disable into better-auth
  config/hooks if supported; add integration test for `/api/auth/*` CSRF + sign-up block.
- [ ] **Public heavy reads unthrottled** (`/api/media/:id` loads Postgres blobs; `/api/posts`
  `ilike %q%`; `/api/stats` calls Filc on cache expiry): add cheap caching/limits without
  throttling legitimate traffic; verify under load.
- [ ] **Upload size bypass & office sniffing**: early `Content-Length` check is skipped when the
  web proxy strips the header (chunked/missing CL) and `parseBody()` still buffers full bodies in
  memory; web origin has no 26m cap. Enforce streaming/size limit on both proxies and API; validate
  ZIP/OLE container structure for office MIME; test oversized/chunked uploads.

## P2 — SEO and content

- [ ] **Pagination/category/query soft-404s + duplicate indexable URLs**
  (`pages/hirek/index.astro:13,24-31,57-66`, `components/ui/CategoryNewsPage.astro:19-22,51-64`,
  category pages `esti-munkarend`, `agazati-alapvizsga`, `mellek-szakkepesites`,
  `versenyeredmeny`): out-of-range `?oldal=`, unknown `?kategoria=`, zero-result pages return 200
  empty self-canonical indexable pages; shared title/description across paginated/filtered URLs.
  Validate page range (redirect/404), validate category list, canonicalize/noindex filtered/empty
  views, unique metadata. Also secondary-only categories in `extraCategories` are missing from
  `postCategories` filter lists (seed vs `seed-legacy-categories.ts`).
- [ ] **BreadcrumbList missing `item` for href-less intermediate crumbs**
  (`apps/web/src/lib/seo.ts:112-117`, many pages incl. `allas`, `ebed`, `egeszsegugy`,
  `erettsegi-vizsga`, `in-memoriam`, `kollegiumi-lehetosegek`, `orokos-okoiskola`, `projekt`,
  `languagecert-vizsgak`, `szakmai-vizsga`, `kozoktatas`, `kozossegi-szolgalat`,
  `nyari-gyakorlatok`, `nyolcadikos`, `technikusi-kepzesek`, `en/admissions`, `en/contact`): give
  non-last crumbs a real URL or omit from visible + JSON-LD.
- [ ] **SearchAction points to noindex/robots-disallowed `/kereses`** (`lib/seo.ts:74-81`,
  `pages/kereses.astro:18`, `pages/robots.txt.ts:9`): remove the action or allow/index search;
  remove `Disallow: /kereses` so noindex is honored; consider search pagination (currently caps 50
  silently).
- [ ] **Weak/duplicate titles and descriptions**: `/szakmai-vizsga` generic title/description/H1;
  thin descriptions (`in-memoriam`, `egeszsegugy`, `erettsegi-vizsga`, `technikusi-kepzesek`,
  `allas`, `nyari-gyakorlatok`, `orokos-okoiskola`, `projekt`, `elerhetoseg`, `en/contact`);
  shared `/hirek`/category titles; empty-excerpt article falls back to global description;
  duplicate seeded titles/excerpts; content QA typo “Kúltúra”.
- [ ] **EN pages mix Hungarian content** (`pages/en/admissions.astro` Hungarian dates + Hungarian
  article links, `pages/en/index.astro` Hungarian news via `LatestNews`, `lib/site.ts` EN menu
  links to Hungarian-only routes): translate/disable untranslated items, mark Hungarian fragments
  `lang="hu"`, decide EN page scope.
- [ ] **Category pages can render empty indexable pages** (`CategoryNewsPage.astro` always 200):
  404/noindex/remove from sitemap when empty; verify seeded categories for
  `mellek-szakkepesites`/`versenyeredmeny`.
- [ ] **404 handling/metadata**: `apps/web/server.mjs` fallback is minimal HTML (no lang/viewport/
  robots/site chrome); `404.astro`/`hirek/[slug].astro` hardcode `locale="hu"` and Layout still
  emits canonical/hreflang on 404 requests. Verify live unknown paths return Astro 404 with correct
  status; suppress canonical/hreflang on noindex/404; add `Disallow: /api/` or decide crawl policy.
- [ ] **Legacy/static news snapshots** (13 static pages hardcode `NewsRows`, 90 links, 16 duplicate
  slugs; legacy `/hirek/<old-slug>` links 404): curate or drive from API; fix stale dates/titles.
- [ ] **Sitemap allow-all glob** (`pages/sitemap.xml.ts:21-27`) includes any future noindex page
  unless manually excluded; make inclusion explicit or filter noindex routes.
- [ ] **Production origin/content verification**: confirm build-time/runtime `PUBLIC_SITE_URL` ==
  `SITE_ORIGIN`; run Rich Results Test/Schema validator on sample pages; confirm category pages
  and live sitemap/RSS/robots; 449 seeded posts lack images (OG fallback hero).

## P2 — accessibility

- [ ] **Editor/gallery alt authoring UI missing** (`gallery-extension.ts` emits `alt: ""`;
  `RichTextEditor.tsx` inserts `${src}` only; `MediaPickerDialog`/`ImageField.tsx` no alt field):
  add alt input to media picker/image insert, persist through image/gallery nodes, render authored
  alt. (Public gallery links have aria-labels; covers use post title.)
- [ ] **Heading hierarchy skips h2** (`NewsRow.astro` h3, `TeacherCard.astro` h3,
  `CardGrid.astro` h3 on pages without section heading: `/hirek`, `/kereses`, `/allas`, `/ebed`,
  `/tanari-kar`, `/nyolcadikos`, `/en/admissions`): add section/visually hidden h2.
- [ ] **`<dl>` order** (`home/Hero.astro`, `home/Introduction.astro`, `ui/StatCards.astro`,
  `ui/StatGrid.astro`: `<dd>` before `<dt>`): put `<dt>` first, visual order via CSS.
- [ ] **Admin i18n leaks/DOM mutation** (`apps/admin/src/lib/i18n.tsx`: dynamic EN strings do not
  reverse; DOM translation rewrites database/editor text; `data-no-translate` unused; image size
  hint 10/25MB mismatch; new labels “Ugrás a tartalomra”, “Kép/Dokumentum keresése”, dynamic
  “Törlés: …” and Zod messages not localized): still open after partial a11y pass.
- [ ] **Admin UX/a11y leftovers**: permission catalog failure leaves `PermissionPicker` spinner;
  `PostsPage` stuck loading/error + missing role alert/aria on some fields; Teachers/Documents
  silent field errors; `MediaPickerDialog` upload/delete refresh after close uses stale query;
  Dashboard error lacks role alert; icon-only buttons use `title` not `aria-label`; role selector
  shown to managers without `users.permissions`, password reset shown for seeded admin to others;
  route-level permission guards/Dashboard card filtering; `LanguageSwitch` aria-pressed;
  remaining low-contrast focus rings/selects; unused `ui.ts buttonDanger`, `auth-ui clearError`.
- [ ] **Remaining public a11y polish**: search visible label/submit button; repeated “Részletek →”
  link names; new-tab link indication; label duplicate nav landmarks (`UpperHeader`, footer); toggle
  mobile menu button label on open; `.petrik-prose img` forces 340px crop; verify admin tables at
  200% zoom/high contrast; YouTube captions/transcripts + consent (one embed `youtube.com`, others
  `youtube-nocookie.com`); hero text contrast over worst-case pixels; axe/Lighthouse on real
  articles/search/contact pages.

## P2 — performance

- [ ] **Hidden mobile hero canvas still animates** (`home/Hero.astro` rAF starts on intersection
  regardless of `xl` visibility): gate on `matchMedia("(min-width:1280px)")`/visibility; check
  mobile INP/battery.
- [ ] **SSR sequential fetch/no cache** (`pages/index.astro`/`pages/en/index.astro` await
  `getPosts` then `getStats`; `lib/api.ts` bare fetch; `server.mjs` no HTML cache): `Promise.all`
  /short cache, measure TTFB; about pages SSR only for stats.
- [ ] **Fonts + static caching** (`Layout.astro` no preload for Archivo/Newsreader; `server.mjs`
  no long cache headers for `/fonts/`, `/img/`, `/media/`): preload primary latin faces + metric
  fallback; add cache headers; verify admin nginx caching/headers live (nginx syntax not run
  locally — no binary).
- [ ] **Admin bundle** 945 kB minified warning: consider dynamic imports/code-splitting.

## P3 — code quality, testing, ops

- [x] **Dead code**: removed `ButtonLink.astro`, admin `listDocuments`/`documentsSchema`,
  `can`, `clearError`, `buttonDanger` (grep-verified unused).
- [ ] **Shared Zod contracts admin/API**: limits aligned manually (500 now); permissions `.max(100)`
  drift; consider shared schema package/generation.
- [ ] **No integration harness**: `bun test` covers pure libs/middleware only; add DB-backed tests
  for auth/permissions, post workflow, media upload/protected docs, seed marker; add mutation tests
  on changed code; consider TLA+/Lean for workflow/permission state machine.
- [ ] **Live proof pending**: `bun run smoke` and browser Lighthouse/manual a11y were not executed
  against a running stack; `verify-petrikhu` end-to-end proof still needed; nginx config syntax
  check in container/CI; production header/cache smoke.
- [ ] **Seed residual edges**: swallowed `seedLegacyCategories` failures still mark done (never
  retry); existing DB upgrade with no seed files gets no backfills/no marker; concurrent boots
  race before marker; document behavior and decide retry/lock policy.
- [ ] **Route/admin leftovers**: `GET /api/admin/posts` unbounded (add pagination/status filter;
  dashboard only needs pending); media delete doesn't check content references
  (`posts.image/gallery/contentHtml`, `documents.file`, `teachers.photo`) -> 409; `filc.ts` outage
  can block up to 4s per request/serve stale + throttle; category slug update conflict returns 500
  instead of 409; search `%`/`_` wildcard handling; malformed JSON error status mapping.
- [ ] **Docs/state sync**: update `docs/feature-map.md synced-at` after committing; commit working
  tree; keep `todos.md` and `docs/mistakes.md` current; add `ADMIN_ORIGIN` to `.env.example`
  documentation (cannot edit template blindly here); update `.env.prod.example` if needed.
- [ ] **Ops follow-ups**: confirm production publishes only `web`/`admin` and `api`/`db` internal;
  Cloudflare Access + unique admin password; seed snapshot availability; legacy category/content QA;
  dependency audit (`bun audit`/lockfile); embedded video privacy decision.
