---
name: petrik-pre-prod-check
description: Run the petrikhu pre-production verification gates before deploying. Use after a change or before shipping web, admin or API updates.
---

# petrikhu pre-production check

`AGENTS.md` (rules/gaps), `README.md` (steps), `deploy.md` (Launchpad flow/troubleshooting) are
sources of truth. No integration suite — these gates + live smoke are evidence.

## Inputs

- Change under review and files/apps touched.

## Steps

1. `bun run verify` exits 0 (lint, tests, secret scan, typecheck, build, feature map). Web TS/
   compiler-binding failure is a real gate failure, not a flake (`AGENTS.md` Gotchas, `deploy.md`).
2. `bun run verify --docker` (or CI compose steps) validates both compose files with placeholder
   env; never print real `.env`. Done when both exit 0.
3. Routes/auth/headers/SSR/UI changed: `verify-petrikhu` local stack — doctor, `bun run smoke`,
   affected path in browser desktop + 390 px (one `h1`, keyboard/focus, reduced-motion, images/alt, no
   console/network errors). Done when observed or listed not run.
4. SEO changed: smoke/browser confirm canonical, hreflang/x-default, JSON-LD, `/sitemap.xml`,
   `/robots.txt`, `/rss.xml`, 404 status. Done when verified or listed not run.
5. Before production confirm `AGENTS.md` Hard rules (Auth/deploy) + `deploy.md` hold in the deploy
   env: prod secret/password not dev; only `web`/`admin` published; admin behind Cloudflare Access;
   origins real https; `TRUST_PROXY` only behind proxy; nginx 26m + headers; CSRF Origin + JSON;
   seed `content_seed_state=done` or first boot without seed files. Done when each holds or is a
   listed deploy blocker.
6. Confirm `AGENTS.md`, `README.md`, `docs/feature-map.md`, `todos.md`, affected `CREATE.md` match diff
   (`bun run check:features` no new staleness after commit). Done when updated.

## Output

Gate-by-gate commands and exit codes, blockers, anything not verified.
