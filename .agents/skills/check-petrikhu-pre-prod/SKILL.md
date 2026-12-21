---
name: check-petrikhu-pre-prod
description: Run the petrikhu pre-production verification gates before deploying. Use after a change or before shipping web, admin or API updates.
---

# Checking petrikhu pre-production

`AGENTS.md` (rules/gaps/workspace), `README.md` (steps/workspace map/compose/troubleshooting) and
`docs/feature-map.md` are sources of truth. No integration suite — these gates + live smoke are
evidence.

## Steps

1. `bun run verify` exits 0 (Turbo lint, tests, secret scan, typecheck, build, feature map across
   workspaces). Web TS/compiler-binding failure is a real gate failure, not a flake (AGENTS Gotchas,
   README troubleshooting).
2. `bun run verify --docker` validates `compose.dev.yaml` (dev) + `compose.yaml` (prod) with placeholder
   env; never print real `.env`. Done when it exits 0. Workspace build: Dockerfiles build from repo
   root, copy root `package.json`/`bun.lock` + `apps/` + `packages/`, and app builds sync
   `packages/assets/public` into app `public/`; CI validates both compose files and builds dev images.
3. Routes/auth/headers/SSR/UI changed: `verify-petrikhu-live-stack` local dev stack (`APP_ENV=dev` via
   `bun run compose`) — doctor, `bun run smoke`, affected path in browser desktop + 390 px (one `h1`,
   keyboard/focus, reduced-motion, images/alt, no console/network errors). Shared UI/contracts
   changes: check both admin + web. Done when observed or listed not run.
4. SEO changed: smoke/browser confirm canonical, hreflang/x-default, JSON-LD, `/sitemap.xml`,
   `/robots.txt`, `/rss.xml`, 404 status. Done when verified or listed not run.
5. Before production confirm AGENTS Hard rules (Auth/deploy/Workspace) hold: `APP_ENV=prod` in root
   `.env`; prod `BETTER_AUTH_SECRET`/`ADMIN_PASSWORD` not dev defaults; prod `compose.yaml` publishes
   no host ports (`tunnel` included); admin behind Cloudflare Access; real https `SITE_ORIGIN`/`ADMIN_ORIGIN`/
   `BETTER_AUTH_URL`/`PUBLIC_SITE_URL`; `TRUST_PROXY` only behind proxy overwriting headers; nginx 26m
   + security headers; CSRF Origin + JSON; seed `content_seed_state=done` or first boot without seed
   files; shared packages/assets in Docker build context; compiler-binding override present. Done when
   each holds or is a listed deploy blocker.
6. Confirm `AGENTS.md`, `README.md`, `docs/feature-map.md`, affected
   `create-petrikhu-web-page`/skills, and local gitignored `todos.md` match diff
   (`bun run check:features`; update feature-map `synced-at` after committing mapped changes). Done
   when updated.

## Output

Gate-by-gate commands and exit codes, blockers, anything not verified.
