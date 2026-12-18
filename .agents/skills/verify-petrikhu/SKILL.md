---
name: verify-petrikhu
description: Launch, doctor and drive the petrikhu stack (web :3003, admin :3002, API :3001) to prove behavior with evidence. Use when verifying a petrikhu change end to end.
---

# verify-petrikhu

Drive the real app like a user. `bun run smoke` (`scripts/smoke.ts`) is the GET driver; unit tests
don't substitute for HTTP/auth/rendered pages.

## Launch

Ports/setup: `README.md`; both modes need root `.env` (never print values).

- **Docker:** `docker compose up --build -d`; ready when `curl -s http://localhost:3001/health`
  returns `{"ok":true}` and `curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/` prints
  `200`.
- **Dev:** `docker compose up -d db`, `bun run db:migrate`, then `dev:api` (:3001), `dev:admin`
  (:5173), `dev:web` (:4321) in separate terminals; ready on same `/health`; use
  `WEB_URL=http://localhost:4321`, admin `:5173`.

Teardown: `docker compose down` keeps DB volume; `down -v` only throwaway DB. Kill dev servers by
job/PID, never process name.

## Doctor (read-only)

```sh
bun run doctor
curl -sS http://localhost:3001/health
curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3003/ http://localhost:3003/hirek
```

All must pass before driving. API down means dynamic pages (`/`, `/hirek`, `/tanari-kar`,
`/dokumentumtar`, `/kereses`) cannot be verified — say so, don't guess.

## Drive

- `bun run smoke` (defaults WEB_URL `http://localhost:3003`, API_URL `http://localhost:3001`; other
  URLs as args): `/health`, `/api/posts` envelope, teachers/documents/stats, `/api` proxy, static +
  dynamic pages (single `h1`), 404, CSP header/meta, robots, sitemap, RSS, admin shell.
- Admin flows (sign-in, users/roles, post workflow, uploads): `http://localhost:3002` (dev `:5173`;
  credentials from `.env` without echoing). `apps/admin/src/pages/` (`LoginPage`, `PostsPage`,
  `UsersPage`, `SettingsPage`). DevTools MCP `lighthouse_audit`/snapshot/trace when available.
- Feature journeys: `docs/feature-map.md`.

## Evidence

Capture exact smoke output, failing status/body, screenshots/Lighthouse traces for UI changes; store
artifacts outside git (never commit `.env`, seed snapshots, `dist/`, evidence). One GET scenario
enough; no load-testing shared services.

## Cleanup

Stop what you started (`docker compose down`, dev jobs via handles); keep evidence; never delete
`pgdata` or files you did not create. Helpers: `smoke`->`scripts/smoke.ts` · `doctor`->
`scripts/doctor.ts` · `verify` -> lint/tests/secret-scan/typecheck/build/feature-map.
