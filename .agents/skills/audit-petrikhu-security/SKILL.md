---
name: audit-petrikhu-security
description: Read-only source-first security audit of petrikhu trust boundaries (API, auth, permissions, CSRF, uploads, limits, headers, secrets, seed). Use for pre-prod/security review.
---

# Auditing petrikhu security

Read-only, source-first trust-boundary audit for petrikhu. Use the global `security-audit` skill for
the full audit workflow; this skill adds repo-specific seams. Do not run live/shared probes, do not
read `.env` values or paste secrets, and do not change code unless fixes are requested. No code
comments.

## Steps

1. Read `AGENTS.md` Hard rules/Gates, `README.md` (workspace map/compose/troubleshooting), and
   target files: `apps/api/src/{index,auth,env,validation,openapi}.ts`,
   `apps/api/src/{routes,middleware,lib,db}/`, `packages/contracts/src/permissions.ts`,
   `compose.yaml`, `apps/admin/nginx.conf`, `scripts/secret-scan.ts`, `.githooks/*`, CI/workflows.
   State scope + trust boundaries before findings.
2. Check every trust boundary (trace last trusted decision; cite `file:line`):
   - **Auth/permissions:** better-auth cookie prefix/trusted origins; roles
     `admin|editor|reviewer|author|inactive` + permission keys; `requirePermission`/`requireAuth`;
     ownership/`exceedsActor`; no self role/permission edits; seeded admin protected; public sign-up
     blocked at HTTP layer; account deletion safeguards/409s; workflow `canEdit`/actions/status
     predicates in transaction.
   - **CSRF/JSON:** `Origin` allowlist (`ADMIN_ORIGIN`, never public site) on cookie
     `/api/admin/*` + `/api/me/*` mutations; `validateJson` requires `application/json` or
     `application/*+json` (415); multipart only uploads; better-auth trusted origins.
   - **Uploads/media:** `contentMatchesMime` + MIME allowlist + own-property maps + 25 MB / early
     `Content-Length` 413; protected documents rules; updates reject `{}` and cannot change `id`;
     `/api/media/{id}` root-relative; media delete reference check; seed media/content bypass checks.
   - **Limits/proxy:** `/api/auth/*` 30/min, `/api/admin/*` 300/min; public reads/media policy;
     `TRUST_PROXY=true` only behind edge overwriting `cf-connecting-ip`/`x-forwarded-for`; `api`/`db`
     never published; nginx `client_max_body_size 26m`; headers only frontend locations, immutable
     assets cache, CSP/frame-ancestors.
   - **HTML/secrets/deploy:** every `contentHtml` write calls `sanitizePostHtml`; public `set:html`
     path safe; admin escaping before TipTap; `.env`/keys/seed snapshots untracked; prod refuses dev
     defaults; real https origins (`SITE_ORIGIN`, `ADMIN_ORIGIN`, `BETTER_AUTH_URL`,
     `PUBLIC_SITE_URL`); prod `compose.yaml` no host ports, `tunnel` included; seeded admin/protected doc?
     Open items: inspect local gitignored `todos.md` for known gaps.
3. Check each finding's exploitability with a concrete actor/input, find the smallest root-cause fix,
   and name the test/gate that would catch it (sanitize, sniff, permissions, media-url, validation,
   routes/auth seam). State verified vs not verified/unverified checks; no live probing/shared load.
4. Output findings by severity (`file:line`, concrete input/actor, impact, smallest fix, test) plus
   short verified/not-verified lists. If asked to fix: smallest change + tests + lint + typecheck +
   `bun run verify --docker`; update docs feature-map/AGENTS/local gitignored `todos.md` as needed.

## Output

Scope, findings by severity with evidence, verified/not-verified checks, next tests.
