---
name: review-petrikhu-changes
description: Review a petrikhu change against its trust boundaries, workflow and frontend contracts. Use for diff/PR reviews or before committing risky petrikhu changes.
---

# Reviewing petrikhu changes

Review connected code, not only the diff. `AGENTS.md` owns gates/hard rules/workspace boundaries
(step 2 checklist); `create-petrikhu-web-page` skill owns page + shared UI reference; conventions in
`edit-petrikhu-api`, `edit-petrikhu-admin`, `create-petrikhu-web-page`. No style nits no gate
enforces.

## Inputs

- Change (diff/file list) and stated intent.

## Steps

1. Map each changed file to a seam/workspace: API routes/types/permissions, contracts
   (`packages/contracts/src`), DB schema/queries/transactions, media upload/serve, HTML render paths
   (`set:html`, TipTap), auth/CORS/rate-limit/headers, admin client/forms, shared UI/theme
   (`packages/ui/src`), web pages/components/styles, assets (`packages/assets/public` + sync),
   tsconfig/turbo/root config, Docker/nginx/CI, docs. Done when mapped or docs-only. Flag any
   app-to-app import, package escape, duplicate shared schema/primitive/style or hand-edited asset
   copy.
2. Trace the last trusted decision point in each seam against every `AGENTS.md` Hard rule (Workspace,
   data scope, untrusted HTML, workflow, users, HTTP/CSRF, uploads, limits/proxy, auth/deploy, seed,
   frontend). Done when every seam has a pass/fail verdict with `file:line`.
3. Check cross-workspace contracts: shared Zod in `@petrikhu/contracts` ↔ API routes ↔ `src/openapi.ts`
   (`zod-openapi.ts` first import in `index.ts`/`openapi.ts` on `@petrikhu/contracts/zod`) ↔ admin
   `apps/admin/src/lib/schemas.ts`/`lib/api.ts`; update
   schemas without default injection; shared UI/tokens in `@petrikhu/ui` ↔ admin + Astro consumers
   (no app-local duplicate); actions/permissions ↔ admin UI; emoji slug fallback ↔ web/sitemap;
   `/api/media/{id}` ↔ web rendering; i18n keys ↔ chrome; shared assets only in `packages/assets
   /public` then synced. Done when no field, envelope, permission key, primitive or asset changed on
   one side only.
4. Check frontend rules on changed markup/styles: lint tokens/section/card; `AGENTS.md` Frontend
   contracts, `create-petrikhu-web-page` accessibility baseline; shared theme tokens in
   `packages/ui/src/theme.css`; admin app classes `lib/ui.ts`. Done when each touched rule is
   verified in code.
5. Findings: severity, `file:line`, concrete failure input/actor, smallest fix. List unverified checks
   and name verification run (`bun run --cwd <workspace> lint/test/typecheck`, `bun run verify
  --docker` dev+prod compose configs, smoke/browser or "not run"). Unit tests live in `apps/*/tests` and
   `packages/*/tests`; pure libs/helpers/contracts/UI only — routes/auth/DB flows still lack a DB
   integration harness. Use `audit-petrikhu-security`/`audit-petrikhu-a11y-seo` for focused audits,
   `simplify-petrikhu-code` for reductions; update `docs/feature-map.md`; local gitignored
   `todos.md` when tracking gaps.

## Output

Findings by severity, plus short "verified"/"not verified" lists.
