---
name: verify-petrikhu
description: Launch, doctor and drive the petrikhu stack (web :3003, admin :3002, API :3001) to prove behavior with evidence. Use when verifying a petrikhu change end to end.
---

# verify-petrikhu

Prove behavior by driving the real app like a user. `bun run smoke` is the scripted GET driver;
`scripts/smoke.ts` is its source. Static unit tests are not a substitute for this skill when the
change touches HTTP, auth or rendered pages.

## Launch

Pick one; both need `.env` at repo root (never print its values).

- **Docker (full stack):**
  `docker compose up --build -d`
  Ready when `curl -s http://localhost:3001/health` returns `{"ok":true}` and
  `curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/` prints `200`.
- **Dev servers:** `docker compose up -d db`, `bun run db:migrate`, then in separate terminals
  `bun run dev:api` (:3001), `bun run dev:admin` (:5173), `bun run dev:web` (:4321).
  Ready on the same `/health` check; use `WEB_URL=http://localhost:4321` and admin on `:5173`.

Teardown: `docker compose down` keeps the DB volume; only use `down -v` on a throwaway DB. Kill
dev servers by their job/PID, never by process name.

## Doctor (read-only)

```sh
bun run doctor
curl -sS http://localhost:3001/health
curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3003/ http://localhost:3003/hirek
```

All must pass before driving further. If the API is down, dynamic pages (`/`, `/hirek`,
`/tanari-kar`, `/dokumentumtar`, `/kereses`) cannot be verified; say so instead of guessing.

## Drive

- Public API + web + SEO + admin shell: `bun run smoke` (defaults WEB_URL `http://localhost:3003`,
  API_URL `http://localhost:3001`; pass other URLs as args). It checks `/health`, `/api/posts`
  envelope, teachers/documents/stats, `/api` proxy, static and dynamic pages (single `h1`), 404
  status, CSP header/meta, robots, sitemap, RSS, admin shell.
- Admin flows (sign-in, users/roles, post workflow, uploads): open `http://localhost:3002`
  (or `:5173` in dev — use the credentials from `.env` without echoing them). Use the admin pages
  in `apps/admin/src/pages/` (`LoginPage`, `PostsPage`, `UsersPage`, `SettingsPage`). Browser
  DevTools MCP `lighthouse_audit` / snapshot / trace when available.
- Feature-specific journeys and paths: `docs/feature-map.md`.

## Evidence

Capture the exact `bun run smoke` output, any failing HTTP status/body, and screenshots or
Lighthouse traces for UI changes. Store throwaway artifacts outside git (e.g. a scratch folder or
the task output); never commit `.env`, seed snapshots, `dist/` or evidence files. One GET scenario
is enough; do not load-test a live/shared service.

## Cleanup

Stop what you started (the Docker stack with `docker compose down`, dev jobs via their handles).
Keep the evidence; never delete `pgdata` or files you did not create.

## Helpers

- `bun run smoke` -> `scripts/smoke.ts`
- `bun run doctor` -> `scripts/doctor.ts`
- `bun run verify` -> lint/tests/secret-scan/typecheck/build/feature-map
