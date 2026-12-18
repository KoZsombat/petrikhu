# Deploying on Launchpad

[Launchpad](https://github.com/KoZsombat/Launchpad) deploys this stack as a **compose project**: it
scans the compose file, publishes selected services, redeploys on push. Hostnames come from the
panel's Traefik + Cloudflare Tunnel or the stack's `tunnel` — never both ([3.1](#31-the-stacks-own-tunnel)).

```
Internet ─ HTTPS ─> Cloudflare (petrik.zsombor.dev, petrik-admin.zsombor.dev)
  panel wildcard tunnel ─> traefik ─┐
  stack `tunnel` ───────────────────┴─> web (Astro SSR :4321) / admin (nginx :80)
        both proxies /api/* ─> api (Hono :3001) ─> db (Postgres, internal)
```

| Hostname | Service | Purpose |
| --- | --- | --- |
| `petrik.zsombor.dev` | `web` | Public site **and** `/api` proxy |
| `petrik-admin.zsombor.dev` | `admin` | Content admin (React SPA) **and** `/api` proxy |

`api` and `db` are never published. Frontends proxy `/api/*` to the API, so root-relative media
references (`/api/media/{id}`) resolve on whichever host renders them; admin uses its own hostname so
the better-auth session cookie is first-party there.

## 1. Launchpad prerequisites

- Launchpad running with `BASE_DOMAIN=zsombor.dev` and shared `web` Docker network.
- Cloudflare wildcard `*.zsombor.dev` points at Traefik (Launchpad's README) — or the two hostnames
  are routed by this stack's own `tunnel`, needing no wildcard (3.1).
- Repository on GitHub with `compose.prod.yaml` on the deployed branch.

## 2. Create the project

1. Launchpad → **New app** → **Compose project**.
2. Source: **GitHub repository**, branch `main`, compose path `compose.prod.yaml`.
3. **Scan compose**. Launchpad pre-fills container ports from `expose:` and asks which services to
   publish; publish exactly two:

   | Service | Container port | Health path | Subdomain |
   | --- | --- | --- | --- |
   | `web` | `4321` | `/` | `petrik` |
   | `admin` | `80` | `/` | `petrik-admin` |

   Leave `api`, `db`, `tunnel` **unpublished**. The scan *suggests* `api` because 3001 looks like HTTP
   — uncheck it; it is reached only via web/admin `/api` proxies. `db` stays internal; `tunnel` has no
   `expose:`/port (cloudflared dials out). Launchpad removes host ports from published services and
   adds Traefik labels on the `web` network; this stack publishes no ports anyway.
4. Deployment target: **This host**.

## 3. Compose variables

Launchpad lists every `${VAR}` placeholder; fill from `.env.prod.example`:

| Variable | Value |
| --- | --- |
| `SITE_ORIGIN` | `https://petrik.zsombor.dev` |
| `ADMIN_ORIGIN` | `https://petrik-admin.zsombor.dev` |
| `POSTGRES_USER` | `petrik` |
| `POSTGRES_PASSWORD` | long random password, URL-safe only (`@`, `:`, `/`, `?` break `DATABASE_URL`) |
| `POSTGRES_DB` | `petrik` |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
| `ADMIN_EMAIL` | your e-mail |
| `ADMIN_PASSWORD` | unique password, at least 8 chars |
| `ADMIN_RESET_PASSWORD` | `false` (set `true` once to reset the seeded admin) |
| `CLOUDFLARE_TUNNEL_TOKEN` | the token of this stack's own tunnel — see [3.1](#31-the-stacks-own-tunnel) |

Load-bearing: `SITE_ORIGIN`, `ADMIN_ORIGIN`, `BETTER_AUTH_SECRET`, `ADMIN_PASSWORD`. Better Auth
rejects a browser origin not in `ADMIN_ORIGIN`; canonical/OG/sitemap URLs come from `SITE_ORIGIN`; the
admin `/api/admin/*` CSRF guard accepts only the admin origin; the API refuses to start in production
with the dev secret or password.

### 3.1 The stack's own tunnel

`tunnel` is a **remotely managed** cloudflared tunnel: compose holds only the token, hostnames/targets
live in the dashboard. Launchpad starts every service in the file, so it can't be `profiles`-gated;
token `${:?}` makes a missing value stop the deploy while parsing.

1. Zero Trust → **Networks → Tunnels → Create a tunnel → Cloudflared**, name `petrik`, copy token into
   `CLOUDFLARE_TUNNEL_TOKEN`.
2. On the tunnel's **Public hostname** tab add both names on the compose network:

   | Hostname | Service |
   | --- | --- |
   | `petrik.zsombor.dev` | `http://web:4321` |
   | `petrik-admin.zsombor.dev` | `http://admin:80` |

3. Cloudflare creates a proxied `CNAME` per name; a specific record wins over `*.zsombor.dev`, taking
   precedence over the panel's tunnel. Remove old `A`/`AAAA` records for the same names.

One hostname belongs to one tunnel. To keep the wildcard → Traefik path, create the tunnel anyway
(Launchpad starts every service) but add **no** public hostname: a valid token with no ingress rules
registers and serves nothing. Never configure the same name on both tunnels. `docker compose -f
compose.prod.yaml logs -f tunnel` shows `Registered tunnel connection` when working, `failed to
authenticate` when the token is wrong/rotated (update and redeploy).

## 4. Deploy

Submit; deploy log: `db` starts, passes `pg_isready`; `api` applies Drizzle migrations, seeds admin,
answers `/health`; `web` builds Astro on `:4321`, `admin` serves SPA on `:80`; tunnel connector
registers and hostnames answer via Traefik or stack `tunnel` per DNS. Open `https://petrik.zsombor.dev`
and `https://petrik-admin.zsombor.dev` (sign in `ADMIN_EMAIL`/`ADMIN_PASSWORD`).

## 5. Protecting the admin hostname

Put admin behind **Cloudflare Access** like the panel: Zero Trust → Access → Add a self-hosted
application for `petrik-admin.zsombor.dev`, policy Allow → your e-mail. Public site needs no policy.

## 6. Redeploys

Use the push webhook, not Actions: 1. Copy project webhook URL + per-app secret from Launchpad.
2. GitHub → Settings → Webhooks → Add: Payload URL = webhook URL; Content type `application/json`;
Secret = webhook secret; Events = **Just the push event**. 3. Push deployed branch; Launchpad
re-reads compose, rebuilds images, swaps the stack; previous stack restarts if new one is unhealthy.

Postgres data lives in named volume `pgdata` (`launchpad-<app>-pgdata`), surviving redeploys.

## 7. Verify a deployment

```bash
curl -sS https://petrik.zsombor.dev/ | head -5      # public site
curl -sS https://petrik.zsombor.dev/api/posts       # API through the site proxy
curl -sS -o /dev/null -w '%{http_code}\n' https://petrik-admin.zsombor.dev/
```

`/health` is internal: `docker compose -f compose.prod.yaml exec api bun -e
"fetch('http://127.0.0.1:3001/health').then(r => console.log(r.status))"`.

## 8. Running the production stack locally

```bash
cp .env.prod.example .env.prod       # fill in values, then:
docker compose -f compose.prod.yaml --env-file .env.prod up -d --build
docker compose -f compose.prod.yaml exec web wget -qO- http://127.0.0.1:4321/ | head -5
```

To browse locally, add a throwaway override publishing `web` and taking the connector out of the way
(`compose.prod.yaml` still needs a non-empty `CLOUDFLARE_TUNNEL_TOKEN` to parse, so put any placeholder
in `.env.prod`):

```yaml
# compose.local.yaml
services:
  web:
    ports:
      - "3003:4321"
  tunnel:
    # exits 0 at once instead of connecting; restart "no" keeps it from looping
    command: ["--version"]
    restart: "no"
```

```bash
docker compose -f compose.prod.yaml -f compose.local.yaml --env-file .env.prod up -d --build
```

`SITE_ORIGIN` must then be `http://localhost:3003` for CSP, canonical URLs and Better Auth origin
checks to match.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `502` on site | `web` listening on `4321`; health path `/`. |
| Site loads, no news | `web` can't reach `api`: `API_INTERNAL_URL=http://api:3001`, `api` health. |
| `/api/...` 500 | Entry is `node server.mjs`; `node dist/server/entry.mjs` has no proxy; see `web` logs. |
| Admin "Invalid origin" | `ADMIN_ORIGIN` exactly matches admin browser origin (scheme+host, no trailing slash) and reaches API. |
| Admin mutation `403 Forbidden origin` | Browser `Origin` in API `ADMIN_ORIGIN` allowlist (admin hostname or localhost :3002/:5173); public-site origin rejected for admin writes. |
| Admin JSON `415` | Send `Content-Type: application/json` (multipart uploads use `multipart/form-data`). |
| Admin loads, all requests 401 | `ADMIN_ORIGIN` contains admin origin; admin built with `VITE_API_URL=ADMIN_ORIGIN`; nginx proxies `/api/` to `api:3001`. |
| API exits immediately | `BETTER_AUTH_SECRET`/`ADMIN_PASSWORD` still dev default; log says which. |
| 429 for everyone at once | `TRUST_PROXY=true` required behind Traefik so limiter sees client IPs. |
| `tunnel` restarts, `failed to authenticate` | Token wrong/rotated: update `CLOUDFLARE_TUNNEL_TOKEN`, redeploy. |
| Compose asks for a variable | Fill every `${VAR:?}`; `:?` is mandatory. |
| `web` build exit 132 / `Illegal instruction` | Host CPU lacks AVX2 (older Xeon panel). `@astrojs/compiler-binding` 0.5.3 shipped BMI2/AVX2 instructions and traps on load (`withastro/compiler-rs#220`); root `overrides` pins 0.5.2, last baseline x86-64 build. Drop once upstream fixes. |
