---
name: edit-petrikhu-database-seed
description: Change the petrikhu Drizzle schema, migrations or content seed in apps/api safely. Use for DB tables, SQL migrations, seed state/backfill or seed content.
---

# Editing petrikhu database schema, migrations and seed

Read `AGENTS.md` (Seed + Hard rules), `README.md` (DB commands), `apps/api/src/db/schema.ts`,
`seed.ts`, `seed-utils.ts`, `seed-*.ts`, `drizzle.config.ts`, `packages/contracts/src/` and
`apps/api/tests/`. No code comments/`any`/`TODO`; never hand-edit committed migrations.

## Steps

1. Read the affected schema/seed path, callers (`routes/*`, `middleware/auth.ts`), contracts in
   `packages/contracts/src/` and existing tests (`apps/api/tests/seed-utils.test.ts`,
   `schema.test.ts`, `sanitize.test.ts`, `sniff.test.ts`). Name tables, columns, constraints, seed
   state transitions and consumers before editing.
2. Schema: edit `apps/api/src/db/schema.ts`; run `bun run db:generate` (Drizzle) to write SQL +
   meta snapshot under `apps/api/drizzle/`; commit new SQL + meta snapshot. Never edit old committed
   migrations; containers run `db:migrate` + `db:seed` on boot. Run `bun run db:migrate` locally
   when verifying; do not delete data without explicit approval.
3. Seed safety (preserve all): content/legacy runs once via `content_seed_state` (`in_progress`
   resumes empty tables after crash; `done` stops content/legacy); missing seed files skip both with
   zero network calls; existing content (except media) skips inserts then backfills once;
   admin/default settings run each boot; `seedTeacherPhotos` returns before fetching when all
   teachers have photos; legacy categories emit all changes incl. empty and keep secondary
   categories primary elsewhere. `apps/api/seed/` is gitignored — never commit snapshots.
4. Seed must not bypass security controls: sanitize every `contentHtml` via `sanitizePostHtml`
   (`apps/api/src/lib/sanitize.ts`); validate media with MIME allowlist + `contentMatchesMime`; do
   not trust legacy source URLs; non-raster media served with `Content-Disposition: attachment`/CSP
   where applicable. Add/update tests in `apps/api/tests/` and `packages/contracts/tests/` if shared
   schemas change.
5. Gates: run `bun run --cwd apps/api lint`, `test`, `typecheck` (+
   `bun run --cwd packages/contracts test` when contracts changed); exercise affected seed/route
   branches (first/empty/re-run/missing files) and record results; no DB integration harness — state
   that instead of claiming coverage. Then `bun run verify --docker` exits 0. Update
   `docs/feature-map.md` + local gitignored `todos.md` if behavior/open issues change.

## Output

Files changed, migration/seed decisions, commands with exit codes, DB/seed branches not verified.
