# Specs

Active specs are local workflow files at `docs/specs/<slug>.md` (untracked; remove the spec, log and
evidence before opening a PR unless the user says otherwise). This README is the tracked template
and rule summary. Keep one spec per feature; ≤5 tasks; tracker is `none` unless a tracker is
configured.

## Template sections (order)

Status: draft | ready; Tracker: none | issue URL; then `## Change brief` (four labeled lines:
Problem, Current behavior, Proposed approach, What could break), `## Problem`, `## Outcome`,
`## Decided`, `## Non-goals`, `## Constraints`, `## Vocabulary` (only repo-specific terms),
`## Tasks`, `## Deferred` (seed specs only; each line names a task), `## Verify`,
`## Open questions`.

- Keep the confirmed change brief identical to the brief the human accepted; set `Status: ready`
  only after the human approves the spec itself, not just the brief.
- One `## Verify` command line at column 0: `ACCEPT: <shell command>` that exits 0 when the outcome
  holds; add manual/test commands on the `Also:` line. `Open questions` must be empty before ready.
- Record model roles and `Cleanup: preauthorized (worktrees/branches, spec/log, evidence, scratch)`
  in `## Decided`; record `Exemplar: <pattern> -> <file>` rows when a pattern is added or changed.
- Normal loop: grill the plan, write the spec, implement one task at a time test-first, run the
  acceptance gate and `./verify.sh`, then update `docs/feature-map.md`/local `todos.md`/decisions.
- Active spec: `docs/specs/workplace-refactor.md` (local; plan Steps 1–9).

See [`docs/CONTEXT.md`](../CONTEXT.md), [`docs/EXEMPLARS.md`](../EXEMPLARS.md),
[`docs/CONSTRAINTS.md`](../CONSTRAINTS.md), [`docs/decisions.md`](../decisions.md) and the
`grill-me` skill guidance for the full interview workflow.
