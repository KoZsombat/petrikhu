# Workplace plan

## Mode
refactor — existing Bun/Turbo apps, tests, hooks, CI, `AGENTS.md`, `README.md`, `docs/feature-map.md`,
`docs/mistakes.md`, `.agents/skills/*` and `scripts/verify.ts` exist and `bun run doctor` reports OK
(38 checks), but root `verify.sh` is absent, the workplace docs (`docs/security.md`,
`docs/CONSTRAINTS.md`, `docs/CONTEXT.md`, `docs/decisions.md`, `docs/EXEMPLARS.md`,
`docs/specs/README.md`, `docs/program.md`) are missing, local `todos.md` still has P0 gaps, and the
current checkout is `spec/ui-audit-fixes` rather than a proven green fresh clone of `main`; mixed
evidence picks the earlier refactor mode, not operate.

## Audit
Inspected on disk: git (`## spec/ui-audit-fixes...origin/spec/ui-audit-fixes`, commits `b84b325` and
`c81a703`), root files (`package.json`, `turbo.json`, `bun.lock`, `compose.yaml`, `.dockerignore`,
`.gitignore`), `apps/*`, `packages/*`, `scripts/{bootstrap,compose,doctor,lint,secret-scan,smoke,verify}.ts`
and `scripts/check-feature-map.sh`, 12 `.agents/skills/*/SKILL.md`, `.githooks/{pre-commit,pre-push}`,
`.github/workflows/ci.yml`, `AGENTS.md`, `README.md`, `docs/{feature-map,mistakes}.md`, all
`apps/*/tests` and `packages/*/tests`, and local gitignored `todos.md`; `bun run doctor` printed
`doctor: OK (38 checks)`. I did not read `.env` values or probe live services.

Findings and gaps:
- **Trust gates exist:** `scripts/verify.ts` runs lint, tests, secret-scan, typecheck, build,
  feature-map and optional compose dev/prod config; pre-commit runs staged secret scan + lint +
  tests; pre-push runs `bun run verify`; CI mirrors verify plus compose config and dev image build;
  `scripts/lint.ts` enforces comments/any/colors/import boundaries; `docs/mistakes.md` records replay
  proofs. No root `verify.sh` exists, so the single human/CI entry is still a TypeScript command.
- **Workplace docs are thin:** `docs/` has only `feature-map.md` and `mistakes.md`. Missing
  `docs/security.md`, `docs/CONSTRAINTS.md`, `docs/CONTEXT.md`, `docs/decisions.md`,
  `docs/EXEMPLARS.md`, `docs/specs/README.md` and `docs/program.md`; the policies live only in
  `AGENTS.md`, `README.md` and skills.
- **Audit ledger still has P0 items:** local `todos.md` lists no disposable-Postgres integration
  harness, no coverage/test-presence floor, no required review/branch protection/dependency/security
  scanning, no browser/a11y/Lighthouse/smoke CI, and no production environment/edge verification.
  It also records P1 SEO/content, P2 accessibility, P3 performance and P4/P5 ops/lean follow-ups.
- **Fresh-clone gate is unproven:** `bun run doctor` passes on this checkout, but the current branch
  is `spec/ui-audit-fixes`; `main` has not been freshly cloned and checked with the full gate in this
  read-only pass. Do not lock new rules or thresholds before that baseline is green.
- **Tests are mostly pure/unit:** `apps/api/tests` and `packages/*/tests` cover helpers, schemas,
  sanitizer, MIME, permissions, UI and gate-script replays, but there is no Postgres-backed route
  harness for auth/permissions/CSRF/workflow/uploads/seed; `docs/mistakes.md` itself notes manual or
  no-DB checks for several seams.
- **CI does not yet cover the full promise:** `.github/workflows/ci.yml` builds dev images only,
  has no prod image build, dependency/CodeQL/audit scan, required-check/branch-protection setup,
  browser/smoke/Lighthouse job, or staging/production verification; `check:features` is advisory
  (`STRICT=1` not set in `scripts/verify.ts` or CI).
- **Risks:** changing tests, lint rules, thresholds or workflows before the baseline would freeze
  the wrong contract; adding browser/integration tooling can require dependencies and services; the
  production edge/Cloudflare Access contract cannot be proven from source alone and must be checked
  by an owner, never by automated live probes.

## Steps
1. **Human review and baseline decision.** Read this `## Audit` and confirm the refactor scope before
   locking rules or changing tests. After approval, record the baseline date, scope and decisions in
   `docs/decisions.md`; do not edit `apps/`, `packages/`, `scripts/`, `.githooks/`, `.github/` or
   `docs/feature-map.md` until the baseline gate is green.
2. **Freeze the oracle tests.** Record the current test and gate files as read-only oracle with
   `git ls-files 'apps/*/tests/**' 'packages/*/tests/**' 'scripts/*' '.githooks/*' > /tmp/petrikhu-oracle-files.txt`
   and treat any change to those tests or gate behavior as a spec decision with a cited clause.
   Run `bun run test` to confirm the frozen oracle passes before any implementation edit.
3. **Make a fresh `main` baseline green.** From a fresh clone or clean worktree run
   `git fetch origin && git switch main && git pull --ff-only && bun install --frozen-lockfile && bun run setup && bun run doctor && bun run verify --docker`;
   if any command fails, stop, write the exact failing command/output to `docs/audit.md`, and fix the
   baseline before refactoring. Confirm `git status --short` is clean and CI is green on `main`.
4. **Add the single root gate `verify.sh`.** Create executable `verify.sh` that runs
   `exec bun run verify --docker "$@"`; run `chmod +x verify.sh`; add `verify.sh`, `scripts/smoke.ts`,
   `scripts/bootstrap.ts`, `scripts/check-feature-map.sh`, `.dockerignore` and `apps/admin/nginx.conf`
   to the `required` list in `scripts/doctor.ts`; update `README.md` and `AGENTS.md` command tables to
   show `./verify.sh`; set `STRICT=1` for the feature-map step in `scripts/verify.ts`; run `bun run doctor && ./verify.sh`.
5. **Write `docs/CONSTRAINTS.md`.** Record the exact refactor constraints from `AGENTS.md` and
   `README.md`: Bun workspaces/Turbo commands, app/package import boundaries, six DB tables, no
   comments/`any`/raw hex, shared contracts/UI/assets ownership, no new dependencies without approval,
   no secrets or `.env*` reads, oracle-test policy and `./verify.sh` acceptance. Run `./verify.sh`.
6. **Write `docs/security.md`.** Record the trust boundaries and controls: better-auth cookie/admin
   origin, CSRF Origin + JSON rules, sign-up disabled, workflow transactions, permissions/ownership,
   upload MIME/body limits, URL/media policy, seed sanitization/one-time admin reset, proxy edge
   contract (`CF-Connecting-IP` only), OpenAPI admin gate, secret scanning, and the production
   owner-check list from `todos.md` P0 #5. Reference `.agents/skills/audit-petrikhu-security/SKILL.md`
   and `docs/mistakes.md`; run `./verify.sh`.
7. **Write `docs/CONTEXT.md` and `docs/EXEMPLARS.md`.** `docs/CONTEXT.md` names the product, six
   tables, workspace map, key terms (`gate`, `admin origin`, `edge`, `media reference`, seeded admin)
   and paths. `docs/EXEMPLARS.md` maps patterns to existing files: API route -> `apps/api/src/routes/posts.ts`,
   shared schema/response -> `packages/contracts/src/responses.ts`, shared UI primitive ->
   `packages/ui/src/components/Dialog.tsx`, web page -> `apps/web/src/pages/hirek/index.astro`, admin
   page -> `apps/admin/src/pages/PostsPage.tsx`, tests -> `apps/api/tests/sanitize.test.ts` and
   `packages/tsconfig/tests/scripts.test.ts`. Run `./verify.sh`.
8. **Write `docs/decisions.md`, `docs/specs/README.md` and `docs/program.md`.** `docs/decisions.md`
   records dated decisions (Bun/Turbo, Astro web + React admin + Hono API, separate admin origin,
   shared `@petrikhu/contracts`/`@petrikhu/ui`, no page builder, admin-gated OpenAPI, edge
   `CF-Connecting-IP` contract, root `verify.sh`). `docs/specs/README.md` holds the spec template and
   `ACCEPT:` rule; `docs/program.md` lists ready/active specs in merge order. Run `./verify.sh`.
9. **Align hooks and CI with the gate.** Update `.githooks/pre-push` to call `./verify.sh`; update
   `.github/workflows/ci.yml` to run `STRICT=1 bun run check:features`, build prod images with
   `APP_ENV=prod` placeholder env, and keep dev image build; add `.github/dependabot.yml` and an
   approved dependency scan command (`bun audit`) policy in `docs/security.md`; document branch
   protection + required `verify`/CI checks in `README.md`/`AGENTS.md`. Do not add live shared-service
   probes. Run `./verify.sh` and inspect workflow YAML with `bun run doctor`.
10. **Add the disposable-Postgres integration harness.** Create `apps/api/tests/integration/` for
    auth/permissions/CSRF, post workflow transitions, uploads/protected media, seed marker/resume and
    route error mapping; add `scripts/verify-integration.ts` and a root `package.json` script
    `test:integration`; wire a disposable `postgres:17-alpine` service in `.github/workflows/ci.yml`.
    Commands: `bun run compose up -d db`, `bun run db:migrate`, `bun run test:integration`,
    `bun run compose down` (use only local/disposable DB and dummy data). Run `./verify.sh` after.
11. **Add the coverage/test-presence floor.** Extend `scripts/verify.ts` (or add
    `scripts/test-presence.ts` called from `verify.ts`) to fail when changed modules/routes lack
    direct tests or required checks/test coverage floors are weakened; add replay tests in
    `packages/tsconfig/tests/scripts.test.ts`; document thresholds in `docs/CONSTRAINTS.md`. Run
    `./verify.sh` and prove a missing-test change exits nonzero.
12. **Add browser/a11y/Lighthouse/smoke CI and production checklist.** Add a CI job that runs
    `bun run compose up --build -d`, `bun run smoke`, desktop 1440 + 390 px browser/keyboard checks
    and axe/Lighthouse evidence for public + admin flows; add any new browser tooling only after an
    approved dependency decision and record artifacts. Add the production owner-verification checklist
    from `todos.md` P0 #5 to `docs/security.md`/`README.md` without probing live/shared services. Run
    `./verify.sh` and record the smoke/browser evidence path.
13. **Verify the refactor entry condition.** On a fresh clone of `main` run
    `bun install --frozen-lockfile && bun run setup && bun run doctor && ./verify.sh`; confirm
    `main` is green in CI, P0 rows in local `todos.md` are closed or explicitly accepted, and the
    oracle tests are unchanged except for spec-approved clauses. Only then switch this plan's
    `## Mode` to `operate` for future refreshes.

## Start the loop
```text
Grill me about docs/workplace-plan.md. Read that file first and turn it into a spec.
```
