# Constraints

Source of truth: [`AGENTS.md`](../AGENTS.md) Hard rules, [`README.md`](../README.md) commands and
`.agents/skills/*/SKILL.md`. This file records refactor constraints and links; it does not replace
those owners.

- **Gate:** `./verify.sh` runs `bun run verify --docker` and forwards extra args; done means it exits
  0. Every code change needs tests + lint + typecheck. Never skip, weaken or delete gates/tests.
- **Stack and workspace:** Bun workspaces (`apps/*`, `packages/*`) + Turbo; apps never import apps;
  packages never import apps; relative imports never escape an app src or package. Shared schemas,
  permissions, responses and types live only in `@petrikhu/contracts`; shared React primitives/theme
  in `@petrikhu/ui`; TS bases in `@petrikhu/tsconfig`; shared assets in `packages/assets/public` with
  sync. No new dependency without explicit approval.
- **Code and docs:** comments are banned in app/package code, tests, scripts, hooks and committed
  configs; no `any`, raw hex, `TODO`/`FIXME`/`HACK`; Markdown allowlist is in `scripts/lint.ts`.
  New workplace docs stay short and link to `AGENTS.md`, `README.md` and skills instead of copying
  rule walls.
- **Data and trust:** only six database tables (`posts`, `teachers`, `documents`, post categories,
  `media`, `site_settings`); no page builder/JSON block renderer. Every `contentHtml` write goes
  through `sanitizePostHtml`; admin origin is never the public site; no secrets, `.env*` reads or seed
  snapshots; no live/shared probes.
- **Oracle tests:** existing tests under `apps/*/tests/` and `packages/*/tests/` plus gate scripts
  are frozen behavior contracts. Changing one requires a spec decision with a cited clause; add new
  tests rather than weakening existing ones.
- **Baseline:** before moving verification files, a clean clone passes
  `bun install --frozen-lockfile && bun run setup && bun run doctor && ./verify.sh`. Stop and report
  if red; do not lock rules or thresholds before the baseline is green.
- **Docs and state:** stable workplace docs are tracked; active specs in `docs/specs/<slug>.md` stay
  local/untracked and are removed before PR. Update `docs/feature-map.md` and local gitignored
  `todos.md` when mapped paths or fixed/remaining issues change.
- **Refactor scope:** branch `spec/workplace-refactor` implements plan Steps 1–9 locally; no push,
  PR update, live probing or GitHub admin/branch-protection API calls in this spec. Branch
  protection and required checks are manual owner steps documented in `README.md` and `AGENTS.md`.

See also: [`docs/security.md`](security.md), [`docs/CONTEXT.md`](CONTEXT.md),
[`docs/decisions.md`](decisions.md), [`docs/EXEMPLARS.md`](EXEMPLARS.md),
[`docs/mistakes.md`](mistakes.md).
