---
name: verify-petrikhu-live-stack
description: Launch, doctor and drive the petrikhu stack (web :3003, admin :3002, API :3001) to prove behavior with evidence. Use when verifying a petrikhu change end to end.
---

# Verify the petrikhu live stack

Drive the real app like a user. `bun run smoke` (`scripts/smoke.ts`) is the GET driver; unit tests
don't substitute for HTTP/auth/rendered pages.

## Launch

Ports/setup: `README.md`; root `.env` (never print values). `APP_ENV=dev` (default) selects
`compose.dev.yaml`.

- **Docker:** `bun run compose up --build -d` (root workspace context; images copy apps + packages +
  lock); ready when `curl -s http://localhost:3001/health` returns `{"ok":true}` and
  `curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/` prints `200`.
- **Dev:** `bun run compose up -d db`, `bun run db:migrate`, then root `bun run dev` (Turbo starts
  API `:3001`, admin `:5173`, web `:4321`) or `bun run dev:api`, `dev:admin`, `dev:web` separately;
  ready on same `/health`; use `WEB_URL=http://localhost:4321`, admin `:5173`.

Teardown: `bun run compose down` keeps DB volume; `bun run compose down -v` only throwaway DB. Kill
dev servers by job/PID, never process name.

## Doctor (read-only)

```sh
bun run doctor
curl -sS http://localhost:3001/health
curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3003/ http://localhost:3003/hirek
```

All must pass before driving. Doctor checks Bun/Node, lockfile, git hooks, required files,
apps/packages (`contracts`, `ui`, `tsconfig`, `assets`), Turbo and root env template. API down means
dynamic pages (`/`, `/hirek`, `/tanari-kar`, `/dokumentumtar`, `/kereses`) cannot be verified — say
so, don't guess.

## Drive

- `bun run smoke` (defaults WEB_URL `http://localhost:3003`, API_URL `http://localhost:3001`; other
  URLs as args): `/health`, `/api/posts` envelope, teachers/documents/stats, `/api` proxy, static +
  dynamic pages (single `h1`), 404, CSP header/meta, robots, sitemap, RSS, admin shell.
- Admin flows (sign-in, users/roles, post workflow, uploads): `http://localhost:3002` (dev `:5173`;
  credentials from `.env` without echoing). `apps/admin/src/pages/` (`LoginPage`, `PostsPage`,
  `UsersPage`, `SettingsPage`). DevTools MCP `lighthouse_audit`/snapshot/trace when available.
  Shared primitives come from `packages/ui`, shared contracts from `packages/contracts`.
- Feature journeys: `docs/feature-map.md`.

## Evidence

Capture exact smoke output, failing status/body, screenshots/Lighthouse traces for UI changes; store
artifacts outside git (never commit `.env`, seed snapshots, `dist/`, evidence). One GET scenario
enough; no load-testing shared services.

## Cleanup

Stop what you started (`bun run compose down`, dev jobs via handles); keep evidence; never delete
`pgdata-dev`, `pgdata` or files you did not create. Helpers: `smoke` -> `scripts/smoke.ts` · `doctor` ->
`scripts/doctor.ts` · `verify` -> Turbo lint/tests + secret-scan/typecheck/build/feature-map (dev+prod
compose configs with `--docker`) · `compose` -> `scripts/compose.ts`.
