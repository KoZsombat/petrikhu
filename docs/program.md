# Program

Ordered workplace specs from [`docs/workplace-plan.md`](workplace-plan.md). Merge/work order below;
active specs stay local at `docs/specs/<slug>.md` and are removed before PR.

| Order | Spec | Scope | Status | Depends on |
| --- | --- | --- | --- | --- |
| Active | `docs/specs/workplace-refactor.md` (local) | Plan Steps 1–9: baseline, `verify.sh`, workplace docs, hooks/CI alignment | implemented / verified | `spec/workplace-refactor` stacked on `spec/ui-audit-fixes` |
| Next 1 | `spec/workplace-integration-harness` (planned) | Plan Step 10: disposable-Postgres integration harness for auth/permissions/CSRF/workflow/uploads/seed + CI service | deferred | workplace-refactor |
| Next 2 | `spec/workplace-test-presence` (planned) | Plan Step 11: coverage/test-presence floor and replay checks in `scripts/verify.ts` | deferred | workplace-refactor, integration-harness |
| Next 3 | `spec/workplace-browser-a11y-ci` (planned) | Plan Step 12: smoke/browser 1440+390/a11y/Lighthouse CI and production owner checklist; dependency approval required | deferred | workplace-refactor |
| Next 4 | `spec/workplace-operate-gate` (planned) | Plan Step 13: fresh clone + `main` green + P0 closed, switch workplace plan mode to `operate` | deferred | all above, PR #6/#7 merged |

 Result: clean clone of `spec/workplace-refactor` at `fa974e03cf` passed
 `bun install --frozen-lockfile`, `bun run setup`, `bun run doctor` (`doctor: OK (44 checks)`) and
 `./verify.sh` (`verify: OK`, all steps PASS). The active spec remains local/untracked; next deferred
 specs stay in the order above.

P0 ledger items and P1–P5 follow-ups remain in local gitignored `todos.md`; this program only tracks
the workplace-plan sequence.
