# Context

Petrik Lajos Két Tanítási Nyelvű Technikum (Budapest) site: public site, admin SPA, JSON API and
Postgres 17. Six database-backed content areas: `posts`, `teachers`, `documents`, post categories,
`media` and `site_settings`; all other public pages are static Astro and there is no page builder.

## Workspace map

| Workspace | Stack and owner |
| --- | --- |
| `apps/web` | Astro 7 SSR + selective prerender, Tailwind v4; public pages/components/layouts/styles |
| `apps/admin` | React 19, Vite, Router, Tailwind v4, TipTap; admin pages/components/API client/i18n |
| `apps/api` | Bun, Hono, Zod, Drizzle, better-auth, zod-to-openapi; routes/middleware/lib/db/seed |
| `packages/contracts` | `@petrikhu/contracts`: canonical schemas, types, permissions, responses, URL helpers |
| `packages/ui` | `@petrikhu/ui`: shared React primitives + `theme.css` tokens/fonts |
| `packages/tsconfig` | `@petrikhu/tsconfig`: shared `base.json`/`react.json` TS bases |
| `packages/assets` | `@petrikhu/assets`: shared fonts/favicons/logos/placeholder + sync |

Commands and environment: [`README.md`](../README.md). Rules: [`AGENTS.md`](../AGENTS.md).
Constraints: [`docs/CONSTRAINTS.md`](CONSTRAINTS.md). Security: [`docs/security.md`](security.md).

## Vocabulary

- **Gate** - an automatic check under `scripts/`, hooks or CI that must exit 0 before work is done;
  root gate is `./verify.sh`.
- **Oracle test** - an existing test under `apps/*/tests/` or `packages/*/tests/` frozen as a
  behavior contract; changing one needs a spec decision with a cited clause.
- **Workplace docs** - short stable docs recording constraints, trust boundaries, context, exemplars,
  decisions, specs workflow and program order.
- **Fresh baseline** - `bun install --frozen-lockfile`, `bun run setup`, `bun run doctor`, then
  `./verify.sh` on a clean clone of the work branch.
- **Admin origin** - URL in `ADMIN_ORIGIN`/`env.adminOrigins` trusted for admin cookies, CORS and
  mutations; never the public site origin.
- **Edge** - the single ingress (Traefik/Cloudflare Tunnel path) that must overwrite
  `CF-Connecting-IP`; the API trusts only that header when `TRUST_PROXY=true`.
- **Media reference** - an allowed media URL: root-relative `/api/media/...`/`/media/...` or an
  `https://` URL; validated in `@petrikhu/contracts` and normalized at render.
- **Seeded admin** - the `ADMIN_EMAIL` account recorded in `site_settings`; protected from self/role
  damage and one-time password reset behavior.
