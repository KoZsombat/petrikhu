# Mistakes -> gates

Repeated mistake classes and gates that prevent them. Add a row only with its gate and replay proof
(fails on bad code, passes on fix; `retro` skill).

| Mistake class | Gate | Replay proof |
| --- | --- | --- |
| Raw colours, non-standard section backgrounds/padding or `rounded-lg` cards in `apps/web` | `bun run lint` (`web/*`, `scripts/lint.ts`, per workspace via Turbo) | add `rounded-lg` next to `bg-petrikcard` in web component → lint exits 1 |
| `any` types, cross-app/folder imports, package-boundary escapes, `TODO` markers, unsolicited Markdown docs | `bun run lint` (`ts/no-any`, `boundary/*`, `no-placeholder`, `md/allowlist`) | add `const x: any = 1` under `apps/api/src` → lint exits 1; add relative import escaping `apps/api/src` or `packages/contracts` → `boundary/cross-app`/`boundary/package` exits 1; add `apps/api/NOTES.md` → `md/allowlist` exits 1 |
| Code comments instead of names/types/tests/docs | `bun run lint` (`no-comments`) | add `// x` under `apps/api/src` → 1; delete → 0 |
| Post HTML written unsanitised | `apps/api/tests/sanitize.test.ts` + review seam | drop `sanitizePostHtml` from a write path or break allow-list → fail/review flags |
| Upload trusted by declared MIME | `apps/api/tests/sniff.test.ts` | make `contentMatchesMime` accept mismatched bytes → fail |
| Media URLs baked with absolute origin | `apps/api/tests/media-url.test.ts` | remove `relativizeMedia` stripping → fail |
| Permission role defaults drift | `packages/contracts/tests/permissions.test.ts` + `apps/api/tests/permissions.test.ts` | drop `posts.publish` from reviewer → fail |
| Update schema `.partial()` injects create defaults (partial update wipes fields) | `apps/api/tests/schemas.test.ts`, `packages/contracts/tests/schemas.test.ts`, `apps/admin/tests/schemas.test.ts` | change `postUpdateSchema` back to `postInputSchema.partial()` → fail |
| JSON validation accepting `text/plain` | `apps/api/tests/validation.test.ts` | remove content-type check from `validateJson` → fail |
| Shared assets duplicated or renamed only in an app copy | `packages/assets/tests/assets.test.ts` + review seam | add/rename a file in `packages/assets/public` without updating expected list/sync → fail; edit `apps/*/public` copy → overwritten by sync/gitignored |
| Duplicate shared Zod schema, React primitive/token or second styling system instead of `@petrikhu/contracts` / `@petrikhu/ui` | `review-petrikhu-changes` Workspace seam + package tests (`packages/contracts/tests`, `packages/ui/tests`) | app-local copy of a shared schema/primitive/theme token → review flags; canonical package schema/theme/component tests fail if shared behavior breaks |
| User manager editing/deleting admins or higher-permission accounts; deleting authors 500s | `review-petrikhu-changes` seam + manual API check (no route harness) | PUT/DELETE as delegated manager → expect 403/409 |
| Editors locked out of own drafts | `review-petrikhu-changes` seam + manual workflow check (no route harness) | create draft as editor → edit must succeed |
| Seed network/overwrite on every boot | `review-petrikhu-changes` + local boot logs (no DB harness) | second boot logs marker skip; missing seed files make no legacy fetch |
| Secrets or seed snapshots tracked | `bun run secret-scan` + `.githooks/pre-commit` | stage fake `AKIA...` token → exit 1 |
| Dev and prod compose services merged behind `profiles` (Launchpad ignores profiles and starts both stacks on one volume/network) | `packages/tsconfig/tests/compose.test.ts` + `bun scripts/compose.ts config --quiet` | put `compose.yaml` dev services or a `profiles:` key back → test fails; dev/prod split stays green |
| OpenAPI extension attached to the API Zod copy while contracts schemas use another Zod instance | `apps/api/tests/openapi.test.ts` + CI prod API image OpenAPI smoke | revert `zod-openapi.ts` to `from "zod"` → CI image smoke exits 1 (`openapi is not a function`) |
