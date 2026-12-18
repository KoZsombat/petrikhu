---
name: edit-petrikhu-shared-packages
description: Safely change shared @petrikhu packages (contracts, ui, tsconfig, assets). Use for canonical Zod/types/permissions, shared React primitives/theme tokens, TS bases or synced assets.
---

# Editing petrikhu shared packages

Read `AGENTS.md` (Workspace + Hard rules) and `README.md` (packages + commands). Packages are
`packages/contracts`, `packages/ui`, `packages/tsconfig`, `packages/assets`. Apps never import apps;
packages never import apps; relative imports never leave their package. No duplicate schemas,
primitives, tokens, styles or asset copies; no code comments/`any`/`TODO`.

## Steps

1. Read the owning package (`src/index.ts`, relevant files, `tests/`, package `README.md` where
   present), its consumers (`apps/api`, `apps/admin`, `apps/web`), and `scripts/lint.ts` boundaries.
   Done when you know exports, callers, tests and safe edit surface.
2. **Contracts (`@petrikhu/contracts`):** edit `packages/contracts/src/*.ts` (canonical Zod schemas,
   types, permission/role catalog `permissions.ts`, response/query/settings schemas), export from
   `src/index.ts`; keys stable (add, never reuse); update schemas stay explicit-optional (no
   `.default()`/`.partial()` injection), create schemas keep defaults. Admin re-exports shared
   schemas via `apps/admin/src/lib/schemas.ts` — migrate local mirrors, never duplicate. Mirror API
   schema changes in `apps/api/src/openapi.ts`; update callers + tests (`packages/contracts/tests/`,
   `apps/api/tests/`, `apps/admin/tests/`).
3. **UI (`@petrikhu/ui`):** shared React primitives in `packages/ui/src/components/`, `cn` in
   `lib/cn.ts`, exports in `src/index.ts`; tokens/fonts/`@font-face` in `src/theme.css` (imported by
   admin `styles.css` + web `styles/{theme,globals}.css`, `@source` covers `packages/ui/src`).
   Admin TSX + Astro consume `@petrikhu/ui`; never copy a primitive/token into an app. Add primitive
   once here + export + tests in `packages/ui/tests/`; admin app recipes stay
   `apps/admin/src/lib/ui.ts`.
4. **Assets (`@petrikhu/assets`):** shared fonts/icons/logos/teacher-placeholder live only in
   `packages/assets/public/`; sync-assets (`packages/assets/src/sync.ts`) runs via app dev/build or
   `bun run --cwd packages/assets sync` and copies them to `apps/admin/public` +
   `apps/web/public`. Generated copies are gitignored — never edit/commit; web-only `img/hero*`,
   `img/partners/`, legacy `media/` stay `apps/web/public`; tests `packages/assets/tests/`.
5. **TS config (`@petrikhu/tsconfig`):** `base.json` (strict, bundler, noEmit) + `react.json` (DOM,
   React JSX) extended by apps/packages; keep app-only options in app config. Web pins TS 6 (`astro
   check` rejects TS 7); other workspaces TS 7; tests `packages/tsconfig/tests/`.
6. Gates: Turbo runs workspace tasks; run `bun run --cwd packages/<pkg> lint`, `test`, `typecheck`
   (where defined) and consuming apps' `typecheck`/`build`; then root `bun run verify --docker` exits
   0. Every code change needs tests + lint + typecheck. Update docs (`docs/feature-map.md`, local
   gitignored `todos.md`, skills/README if rules changed).

## Output

Files changed, boundary/export decisions, commands with exit codes, any consumers/tests not verified.
