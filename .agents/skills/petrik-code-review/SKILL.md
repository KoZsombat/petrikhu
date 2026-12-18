---
name: petrik-code-review
description: Review a petrikhu change against its trust boundaries, workflow and frontend contracts. Use for diff/PR reviews or before committing risky petrikhu changes.
---

# petrikhu code review

Review connected code, not only the diff. `AGENTS.md` owns gates/hard rules (step 2 checklist);
`CREATE.md` owns page reference; conventions in `petrik-api`, `petrik-admin`, `petrik-web-pages`. No
style nits no gate enforces.

## Inputs

- Change (diff/file list) and stated intent.

## Steps

1. Map each changed file to a seam: API routes/types/permissions, DB schema/queries/transactions,
   media upload/serve, HTML render paths (`set:html`, TipTap), auth/CORS/rate-limit/headers, admin
   client/forms, web pages/components/styles, Docker/nginx/CI, docs. Done when mapped or docs-only.
2. Trace the last trusted decision point in each seam against every `AGENTS.md` Hard rule (data scope,
   untrusted HTML, workflow, users, HTTP/CSRF, uploads, limits/proxy, auth/deploy, seed, frontend).
   Done when every seam has a pass/fail verdict with `file:line`.
3. Check cross-app contracts: Zod↔route↔OpenAPI (`src/openapi.ts`, first import `zod-openapi.ts`),
   update schemas without default injection, surfaces↔`apps/admin/src/lib/api.ts`, actions/permissions
   ↔ admin UI, emoji slug fallback↔web/sitemap, `/api/media/{id}`↔web rendering, i18n keys↔chrome.
   Done when no field, envelope or permission key changed on one side only.
4. Check frontend rules on changed markup/styles: lint tokens/section/card; `AGENTS.md` Frontend
   contracts, `CREATE.md` accessibility baseline. Done when each touched rule is verified in code.
5. Findings: severity, `file:line`, concrete failure input/actor, smallest fix. List unverified
   checks and name verification run (`typecheck`, `build`, `verify`, smoke/browser or "not run").
   Pure libs/middleware have tests; routes/auth/DB flows do not yet.

## Output

Findings by severity, plus short "verified"/"not verified" lists.
