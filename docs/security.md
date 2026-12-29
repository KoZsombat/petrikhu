# Security and trust boundaries

Source of truth: [`AGENTS.md`](../AGENTS.md) Hard rules, [`docs/mistakes.md`](mistakes.md),
`.agents/skills/audit-petrikhu-security/SKILL.md` and `todos.md` (local gitignored ledger).

## Trust boundaries

- **Auth and admin origin:** better-auth cookie prefix `petrik`; `trustedOrigins` =
  `env.adminOrigins`; admin behind Cloudflare Access on its own origin. Cookie `/api/admin/*` and
  `/api/me/*` mutations require `Origin` in `env.adminOrigins` plus JSON/multipart content type.
  Public sign-up is disabled in better-auth and all sign-up path variants return 403. Seeded admin
  identity is recorded in `site_settings`; `ADMIN_RESET_PASSWORD` consumes a one-time marker and
  never promotes an unrelated account.
- **Permissions and workflow:** roles `admin|editor|reviewer|author|inactive` plus valid extra
  permissions from `@petrikhu/contracts`; `requirePermission`/`requireActor`/ownership checks and
  `exceedsActor`; no self role/permission edits; seeded admin protected; workflow transitions and
  audit log commit in one transaction with status/ownership predicates; reject needs a note, approve
  needs `posts.publish`. Post category mutations require `posts.review` and handle `extraCategories`.
- **Uploads and media:** allowlist + `contentMatchesMime` + structured ZIP/OLE Office validation;
  25 MB limit with streaming `bodyLimit` and early `Content-Length`; own-property MIME maps;
  root-relative `/api/media/{id}`; non-raster media served with `Content-Disposition: attachment` +
  sandbox CSP; `protected` documents hide the public file; updates reject `{}` and cannot change `id`.
  Shared URL fields allow root-relative `/api/media/...`/`/media/...` or `https://` and normalize at
  render; teacher email is validated.
- **HTML and seed:** every `contentHtml` write calls `sanitizePostHtml`; seeded posts/galleries/media
  are sanitized and validated against the same media allowlist/sniff/25 MB; teacher photo schemes are
  checked; one-time legacy seed markers and admin/default seed behavior follow `AGENTS.md`.
- **Proxy, API and edge:** the public web proxy allowlists only public GET/HEAD API routes
  (`/api/posts`, `/api/post-categories`, `/api/teachers`, `/api/documents`, `/api/stats`,
  `/api/media/:id`) and blocks `/api/admin/*`, `/api/auth/*`, `/api/me/*`, `/openapi.json`, `/docs`;
  it strips client proxy headers and enforces the 26 MB body cap. Admin nginx overwrites
  `X-Forwarded-For`/proto and forwards edge `CF-Connecting-IP`. The API trusts only
  `CF-Connecting-IP` when `TRUST_PROXY=true`; the single edge must overwrite it. `/openapi.json` and
  `/docs` require admin auth; CSP is strict for normal API responses and allows Swagger UI assets only
  on `/docs`.
- **Prod proxy trust invariant:** `compose.yaml` keeps `TRUST_PROXY="true"` intentionally. It is safe
  only while exactly one edge fronts the API and overwrites `CF-Connecting-IP`: either Launchpad
  Traefik + Cloudflare tunnel or the compose `tunnel` service, never both, with `api`/`db` never
  published. Admin nginx overwrites `X-Forwarded-For`/proto and forwards the edge-set
  `CF-Connecting-IP`; public web strips client proxy headers. Adding a second proxy, publishing the
  API, or passing a client-supplied `CF-Connecting-IP` breaks rate-limit identity. Do not flip
  `TRUST_PROXY` to `false` as a workaround: fix the edge topology or stop exposing the API.
- **Limits and caching:** `/api/auth/*` 30/min and `/api/admin/*` 300/min; stats cached 60 s with
  `max-age`/`stale-while-revalidate`; media ETag/304, immutable cache and zero-copy response; literal
  LIKE escaping and offset bounds. No anonymous public limiter was added; load-test before adding
  edge/API limits.
- **Secrets:** `scripts/secret-scan.ts` + staged pre-commit scan; no tracked `.env*`, keys, seed
  snapshots or generated assets; never read `.env*` values or probe live/shared services.

## Dependency and vulnerability triage

- CI runs blocking `bun audit --audit-level=high`; high/critical advisories block merges and require
  an explicit fix or recorded owner acceptance with a revisit trigger. Lower-severity advisories are
  triaged in local `todos.md` and Dependabot PRs.
- `.github/dependabot.yml` checks npm (including `bun.lock`) and GitHub Actions weekly; CodeQL
  analyzes `javascript-typescript` on pushes and pull requests. Dependency upgrades still require
  tests, lint, typecheck and `./verify.sh`.

## Production owner verification checklist

These require an owner check against the real deployment; do not run automated live/shared probes
from this repo:

- Prod `compose.yaml` publishes no host ports; `api`/`db` remain internal; `tunnel` is included there;
  dev `compose.dev.yaml` ports bind `127.0.0.1`.
- Cloudflare Tunnel/Access protects the admin hostname; the single edge overwrites
  `CF-Connecting-IP`; admin nginx overwrites `X-Forwarded-For`/proto; public web returns 404 for
  `/api/admin/*`, `/api/auth/*`, `/api/me/*`, `/openapi.json`, `/docs`.
- Real HTTPS non-local origins for `SITE_ORIGIN`, `ADMIN_ORIGIN`, `PUBLIC_SITE_URL`,
  `BETTER_AUTH_URL`; `BETTER_AUTH_URL` equals one `ADMIN_ORIGIN` entry; prod `env.ts` refuses
  http/localhost/loopback/`.local` values and dev defaults. `compose.yaml` prod logging uses the
  `json-file` rotation anchor and pinned `postgres`/`cloudflared` tags. PostgreSQL TLS/off-host
  backups/restore drill per [`docs/operations.md`](operations.md); SMTP/Resend delivery; secret
  rotation; host firewalling; unique production admin password; no dev defaults.
- Public statistics/media/search cache and bounds hold under expected load; owner decides whether
  edge/API public limits are needed; record results and any residual risk in `todos.md`.
- Confirm branch protection and required checks in GitHub settings per `README.md`/`AGENTS.md`;
  repository settings are manual owner actions, not changed by repo code.

See also: [`docs/CONSTRAINTS.md`](CONSTRAINTS.md), [`docs/CONTEXT.md`](CONTEXT.md),
[`docs/decisions.md`](decisions.md), [`docs/mistakes.md`](mistakes.md),
[`docs/operations.md`](operations.md).
