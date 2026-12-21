# Decisions

Dated decisions for the workplace refactor; append a line per decision with the reason and revisit
trigger.

- 2026-12-20  Workplace plan mode is `refactor`  because existing apps/tests/doctor pass, but root `verify.sh` and workplace docs are missing, P0 ledger gaps remain and `main` is not freshly verified  revisit if: fresh clone passes doctor + `./verify.sh` and P0 is closed, then switch to `operate`.
- 2026-12-20  Spec scope is plan Steps 1–9; Steps 10–13 are deferred to `docs/program.md`  because workplace baseline, gate and docs must be stable before integration/browser CI and operate-gate work  revisit if: this refactor is complete or scope changes.
- 2026-12-20  Work branch is `spec/workplace-refactor` stacked on `spec/ui-audit-fixes`; fresh baseline runs on that branch, `main` is confirmed after PR #6/#7 land  because audit fixes are still in open PRs and workplace docs reference their trust boundaries  revisit if: PRs merge earlier or branch base changes.
- 2026-12-20  Root gate is `verify.sh` running `bun run verify --docker` by default  because humans, hooks, doctor and CI need one entry while compose prod validation stays in the gate  revisit if: compose validation becomes optional or slower.
- 2026-12-20  Feature-map checking is strict (`STRICT=1`) in `scripts/verify.ts` and CI  because mapped drift must fail instead of warning  revisit if: mapped paths are reorganized.
- 2026-12-20  Workplace docs are short tracked pointers; active `docs/specs/<slug>.md` stays local/untracked and is deleted before PR  because rules already live in `AGENTS.md`/`README.md`/skills and local specs are workflow state  revisit if: docs drift or spec archiving changes.
- 2026-12-20  No new dependencies in this refactor; use existing Bun, Turbo, Docker, scripts and GitHub Actions  because the workplace track is documentation, gates and CI configuration  revisit if: browser/a11y/Lighthouse or integration specs need approved tooling.
- 2026-12-20  CI adds weekly Dependabot (npm + github-actions), CodeQL (javascript-typescript) and blocking `bun audit --audit-level=high`  because dependency and security scanning need automated gates  revisit if: triage noise blocks unrelated merges or tooling changes.
- 2026-12-20  Branch protection and required checks are manual owner steps documented in `README.md`/`AGENTS.md`; no GitHub admin API calls in this spec  because live repository settings are an owner action and not source-controlled  revisit if: the repo gets a managed settings workflow.
- 2026-12-20  No push, PR update or live/shared probes in this spec; commit locally on `spec/workplace-refactor`  because the scope is local gate/docs and CI files  revisit if: user explicitly asks to publish.
- 2026-12-20  Fresh-clone baseline on `spec/workplace-refactor` passed: `bun install --frozen-lockfile`, `bun run setup`, `doctor: OK (38 checks)`, `bun run verify --docker` → `verify: OK`  because transformations must start from a green tree  revisit if: any later gate fails.
