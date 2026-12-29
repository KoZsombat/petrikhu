# Operations runbook

Prod is `compose.yaml` (`db`, `api`, `admin`, `web`, `tunnel`; volume `pgdata`; no published host
ports). Select it with `APP_ENV=prod`; `scripts/compose.ts` refuses `down -v`/`--volumes` in prod
because that deletes `pgdata`. `compose.dev.yaml` and `pgdata-dev` are local only.

## Backups

- `bun run backup` runs `pg_dump -Fc` inside the `db` service with `docker compose exec -T`, writes
  `backups/petrik-<timestamp>.dump`, creates `backups/`, and exits non-zero on failure. It prints only
  the output path, never env values; `backups/` is gitignored and must never be committed.
- Keep at least one copy off-host and encrypted. Example daily cron on the prod host (adjust the
  checkout path and off-host target; do not put credentials on the command line):
  `15 2 * * * cd /srv/petrikhu && APP_ENV=prod bun run backup >> /var/log/petrik-backup.log 2>&1`
  followed by an off-host copy (`restic`/`rclone`/`rsync` over SSH) and retention (for example
  7 daily, 4 weekly, 3 monthly). Alert when the newest dump is missing, zero bytes, or older than
  26 hours.
- Dumps contain personal data and password hashes; restrict host file permissions and off-host
  access, and test restore before relying on retention.

## Restore drill

Run a drill after changing backup/restore tooling and at least quarterly. Never restore over prod.

1. Take a fresh dump with `APP_ENV=prod bun run backup` and verify the file is non-empty.
2. Restore into a temporary database in the `db` service, never into the live database:
   `docker compose -f compose.yaml exec -T db sh -c 'createdb -U "$POSTGRES_USER" petrik_restore'`
   `docker compose -f compose.yaml exec -T db sh -c 'pg_restore --no-owner --clean --if-exists -U "$POSTGRES_USER" -d petrik_restore' < backups/petrik-<timestamp>.dump`
3. Verify row counts for the six public content tables against the source or pre-backup manifest:
   ```sh
   docker compose -f compose.yaml exec -T db sh -c 'psql -U "$POSTGRES_USER" -d petrik_restore' <<'SQL'
   SELECT 'posts' AS t, count(*) FROM posts
   UNION ALL SELECT 'teachers', count(*) FROM teachers
   UNION ALL SELECT 'documents', count(*) FROM documents
   UNION ALL SELECT 'post_categories', count(*) FROM post_categories
   UNION ALL SELECT 'media', count(*) FROM media
   UNION ALL SELECT 'site_settings', count(*) FROM site_settings;
   SQL
   ```
   Also confirm `site_settings` has the seeded admin marker and no dev defaults, and inspect the
   latest posts/media rows.
4. Run the stack against the temporary database in a non-prod environment or validate via
   `psql`; sign in to the admin, open news/media, and check for errors. Record the dump timestamp,
   row counts and result in local `todos.md` or the ops log.
5. Drop the temporary database:
   `docker compose -f compose.yaml exec -T db sh -c 'dropdb -U "$POSTGRES_USER" petrik_restore'`.

## Uptime monitoring

- Use an external HTTPS monitor (outside the host/Cloudflare tunnel) every 1-2 minutes with TLS
  expiry alerts and an on-call notification channel.
- Public site: `GET https://petrik.hu/` expects `200` with site HTML; also check one DB-backed page
  such as `/hírek` (or an English news path) so API/DB failures are caught.
- Admin shell: `GET https://admin.petrik.hu/` expects the Cloudflare Access login/redirect (`302`)
  or the admin SPA `200` when the monitor is allowed; a `5xx`, connection error, or unexpected
  public `200` without Access is a page.
- Monitor public site and admin shell, not internal `api`/`db` hostnames; do not add public probes
  for `/api/admin`, `/api/auth`, `/api/me`, `/openapi.json` or `/docs`.

## Log rotation

- `compose.yaml` sets the `x-logging` `json-file` driver with `max-size: 10m` and `max-file: 3` on
  every prod service (`db`, `api`, `admin`, `web`, `tunnel`), capping Docker log growth on disk.
- Keep host/edge logs (Cloudflare, Traefik/Launchpad, cron output) rotated separately by the host
  and edge providers; ship important logs off-host if retention beyond local rotation is needed.
- Never log env values or secrets; API logs are operator-facing and keep no request bodies or auth
  material.

## Pre-deploy and rollback

1. Before `APP_ENV=prod bun run compose up -d --build`, run `bun run backup`, confirm the dump is
   non-zero, and let the off-host copy finish. Note the current deployed commit/tag and any pending
   migration.
2. Deploy from a clean commit: `APP_ENV=prod bun run compose up -d --build`, then check `ps`,
   `/health`, public site and admin sign-in.
3. Image pins: `compose.yaml` uses tested exact tags `postgres:17.12-alpine` and
   `cloudflare/cloudflared:2026.12.2` (not `latest`); `compose.dev.yaml` uses the same Postgres pin.
   Upgrade a pin deliberately, verify the tag exists, run `bun run verify --docker`, and record the
   tested tag. App images are built from the checked-out commit.
4. Rollback the app by checking out the previous known-good commit (or reverting the deploy commit)
   and running `APP_ENV=prod bun run compose up -d --build`. Migrations are forward-only: if the
   rollback crosses an incompatible migration, stop, restore the pre-deploy dump into a fresh
   `pgdata` using the restore drill, then deploy the previous commit. Never delete the volume
   without a verified backup; the compose guard blocks `down -v` in prod.
