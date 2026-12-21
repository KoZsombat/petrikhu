---
name: add-petrikhu-tests-lint-gates
description: Add or change petrikhu tests, lint rules or repository gates in the right workspace. Use for unit tests, scripts/lint.ts rules, hooks, CI, verify, doctor or Turbo tasks.
---

# Adding petrikhu tests, lint rules and gates

Read `AGENTS.md` (Gates + Workflow), `README.md` (commands), `scripts/lint.ts`, `scripts/verify.ts`,
`scripts/doctor.ts`, `turbo.json`, `.githooks/*`, `.github/workflows/ci.yml` and the owning
workspace/tests. No code comments; tests must catch a real failure, not wiring/echoes/tautologies.

## Steps

1. Locate tests: `apps/api/tests/`, `apps/admin/tests/`, `apps/web/tests/`, `packages/*/tests/`;
   tests live with the workspace, not root `tests/`. Root `bun run test` runs Turbo `test` (`bun test`
   per workspace); per-package: `bun run --cwd <workspace> test`. Pure helpers/middleware/contracts/UI
   are unit-tested; auth/DB/routes lack a DB integration harness — exercise changed branches manually
   and report it.
2. Tests-first for pure logic: write the failing test, confirm it fails without the fix, implement
   the smallest fix, confirm it passes. Never skip/weaken/delete a failing test to pass; update stale
   assertions only when behavior intentionally changed.
3. Custom lint rules live in `scripts/lint.ts` and run via Turbo per workspace: **code comments
   banned** in app/package code, tests, scripts, hooks and committed configs (exempt: shebangs,
   `.env*.example`, committed SQL migrations — explain via names/types/tests/docs); no raw hex /
   wrong section backgrounds / `py-*` / `rounded-lg` cards in web; no `any` in apps/packages; import
   boundaries (cross-app relative, import direction, package escapes); no `TODO`/`FIXME`/`HACK`;
   Markdown allowlist (`README`, `AGENTS`, `THIRD_PARTY_NOTICES`, `docs/`, `packages/*/README.md`,
   `.agents/skills/*/SKILL.md`; local `todos.md`).
4. For each new/changed rule: add a replay proof in `docs/mistakes.md` (a small failing probe,
   observed exit 1, removed/restored -> exit 0); update `AGENTS.md` Gates/README if rule behavior
   changes; run `bun run lint` and report exact result.
5. Gate wiring: pre-commit `.githooks/pre-commit` runs staged secret scan + lint + tests; pre-push
   runs `bun run verify`; `scripts/verify.ts` runs lint/tests/secret-scan/typecheck/build/feature-map
   (`--docker` adds dev `compose.dev.yaml` + prod `compose.yaml` config); CI `.github/workflows/ci.yml` runs
   verify steps + dev/prod compose validation + dev image build; `scripts/doctor.ts` checks required
   files/packages/skills; `turbo.json` owns `dev`/`build`/`typecheck`/`test`/`lint` tasks. Keep hooks,
   CI, `package.json` scripts and docs in sync when a gate changes.
6. Run scoped `bun run --cwd <workspace> lint`, `test`, `typecheck`; then root `bun run lint` and
   `bun run verify --docker` exits 0. Report commands, exit codes and any unverified gate.

## Output

Files/rules changed, failing probe evidence, commands with exit codes, gates not run.
