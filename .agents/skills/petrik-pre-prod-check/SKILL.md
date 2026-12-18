---
name: petrik-pre-prod-check
description: Run the petrikhu pre-production verification gates before deploying. Use after a change or before shipping web, admin or API updates.
---

# petrikhu pre-production check

`AGENTS.md` (commands, hard rules, known gaps), `README.md` (maintainer steps) and `deploy.md`
(Launchpad production flow, troubleshooting) are the sources of truth. This skill orders the gates
and defines when done. There is no integration test suite; the gates below plus a live smoke are
the evidence.

## Inputs

- The change under review and the files/apps it touches.

## Steps

1. Run `bun run verify`; it must exit 0 (lint, unit tests, secret scan, typecheck, build, feature
   map). If `apps/web` fails on TS version/compiler binding, treat it as a real gate failure, not a
   flake (`AGENTS.md` Known facts, `deploy.md` troubleshooting).
2. Run `bun run verify --docker` (or the compose steps in CI) so both compose files validate with
   placeholder env vars. Done when both exit 0; never print real `.env` values.
3. If the change touches routes, auth, headers, SSR or UI, follow the `verify-petrikhu` skill on a
   local stack: doctor, `bun run smoke`, then the affected user path in a browser at desktop and
   390 px (one `h1`, keyboard/focus, reduced-motion, images/alt, no console/network errors).
   Done when each check is observed or listed as not run.
4. If the change touches SEO plumbing, confirm with smoke/browser: canonical, hreflang/x-default,
   JSON-LD, `/sitemap.xml`, `/robots.txt`, `/rss.xml`, and 404 status behavior. Done when verified
   or listed as not run.
5. Before production, confirm the hard rules in `AGENTS.md` and `deploy.md` hold in the deployment
   env: production secret/password are not dev defaults, only `web`/`admin` are published, admin is
   behind Cloudflare Access, `SITE_ORIGIN`/`ADMIN_ORIGIN`/`PUBLIC_SITE_URL`/`BETTER_AUTH_URL` are
   real https origins, `TRUST_PROXY=true` only behind the proxy, admin nginx has 26m upload cap +
   security headers, CSRF Origin + JSON checks remain on admin mutations, seed has the
   `content_seed_state=done` marker (or a first boot without seed files). Done when each holds or is
   a listed deploy blocker.
6. Confirm `AGENTS.md`, `README.md`, `docs/feature-map.md`, `todos.md` and any affected
   `CREATE.md` match the diff. Done when docs and map are updated (`bun run check:features` shows no
   new staleness after commit).

## Output

Gate-by-gate results with commands and exit codes, blockers, and anything not verified.
