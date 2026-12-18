---
name: simplify-petrikhu-code
description: Lazily simplify petrikhu code by deleting dead weight and duplication safely. Use for ponytail-style smallest safe reduction, cleanup or refactor with measured proof.
---

# Simplifying petrikhu code

Lazy senior mode: the smallest safe reduction that fully solves the task. Read `AGENTS.md` +
`README.md`, target files and callers first. No new dependencies, abstractions, wrappers,
minification/obfuscation, or comment excuses; code comments are banned. Do not delete required
content, tests, security controls, docs or feature-map/AGENTS facts or break behavior.

## Steps

1. Read target + callers + owning tests/lint rules; name behavior contracts to preserve. Baseline
   measure: chars/LOC (`wc -lc`), duplicates/exports/dead branches (`rg`), and baseline test/lint
   status if known. Record numbers before edits.
2. Find safe reductions: delete dead code/unused exports/aliases/shims/placeholders, merge duplicated
   helpers/schemas/components into their canonical owner (shared contracts/UI/assets via
   `edit-petrikhu-shared-packages` rules), reuse existing patterns, remove over-engineered layers and
   redundant files, simplify control flow. Prefer boring existing conventions; no second convention.
3. Clean cutover: migrate every caller and remove obsolete code/exports/comments/aliases/re-exports;
   no shims or compatibility wrappers unless explicitly required. Keep behavior, validation,
   sanitization, auth, accessibility, tests and docs intact; if behavior changes, use
   `add-petrikhu-tests-lint-gates` tests-first.
4. Verify: record result chars/LOC; run scoped `bun run --cwd <workspace> lint`, `test`,
   `typecheck`, `build` (where defined), then root `bun run lint` + `bun run verify --docker` exits
   0. Exercise affected UI/API flow per `verify-petrikhu-live-stack` or state not run. Update
   `docs/feature-map.md`, local gitignored `todos.md`, and owning docs/skills.
5. Report baseline vs result bytes/LOC, files/additions/deletions, exact commands/exit codes, and
   anything not verified.

## Output

Baseline → result metrics, deleted/merged items, commands with exit codes, unverified items.
