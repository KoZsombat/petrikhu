---
name: petrik-code-review
description: Review a petrikhu change against its trust boundaries, workflow and frontend contracts. Use for diff/PR reviews or before committing risky petrikhu changes.
---

# petrikhu code review

Review the connected code, not only the diff. `AGENTS.md` holds the rule-to-gate table and hard
rules; `CREATE.md` holds public-page reference; domain conventions live in `petrik-api`,
`petrik-admin` and `petrik-web-pages`. No style nits that no gate enforces.

## Inputs

- The change (diff or file list) and its stated intent.

## Steps

1. List every touched seam: API routes/types/permissions, DB schema/queries/transactions, media
   upload/serve, HTML render paths (`set:html`, admin TipTap), auth/CORS/rate-limit/headers, admin
   client/forms, web pages/components/styles, Docker/nginx/CI, docs. Done when each changed file is
   mapped to a seam or marked docs-only.
2. For each seam, trace the server-side control at the last trusted decision point:
   `requirePermission`/ownership (`canEdit` union in `routes/posts.ts`), workflow transitions +
   `post_audit_log` in one transaction with status/ownership predicates in the `WHERE`,
   `sanitizePostHtml` on every `contentHtml` write, `contentToHtml` escaping in admin, upload sniff
   + early size check + own-property MIME maps, permission ceiling / admin-target protection /
   seeded-admin guard / delete-with-posts 409 / PUT `{}` 400, Origin + JSON content-type on
   `/api/admin/*` and `/api/me/*`, rate-limit scope, protected document file masking, seed marker
   and zero-network boot without seed files, `TRUST_PROXY`/security headers, `api`+`db` unpublished.
   Done when every changed seam has a pass/fail verdict with `file:line` evidence.
3. Check contracts between apps: Zod schema ↔ route ↔ OpenAPI (`src/openapi.ts`, first import
   `zod-openapi.ts`), update schemas have no `.default()` injection, API envelopes/shapes ↔
   `apps/admin/src/lib/api.ts`, actions/permissions ↔ admin UI, emoji slug fallback ↔ web/sitemap,
   `/api/media/{id}` references ↔ web rendering, i18n keys ↔ chrome. Done when no field, envelope or
   permission key changed on one side only.
4. Check frontend rules on changed markup/styles: tokens/section/card rules via `bun run lint`; one
   `h1`, skip link, alt/labels, keyboard nav, reduced-motion, English defaults on `/en/*`, admin
   focus/error semantics, media picker pagination. Done when each touched rule is verified in code.
5. Report each finding with severity, `file:line`, concrete failure input/actor, smallest fix. List
   checks not verified. Done when the review names the verification actually run (`typecheck`,
   `build`, `bun run verify`, smoke/browser check, or "not run"). Pure libs/middleware have tests;
   routes/auth/DB flows do not yet.

## Output

Findings ordered by severity, plus a short "verified" and "not verified" list.
