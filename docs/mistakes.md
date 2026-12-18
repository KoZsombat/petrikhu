# Mistakes -> gates

Repeated mistake classes and gates that prevent them. Add a row only with its gate and replay proof
(fails on bad code, passes on fix; `retro` skill).

| Mistake class | Gate | Replay proof |
| --- | --- | --- |
| Raw colours, non-standard section backgrounds/padding or `rounded-lg` cards in `apps/web` | `bun run lint` (`web/*`, `scripts/lint.ts`) | add `rounded-lg` next to `bg-petrikcard` in web component → lint exits 1 |
| `any` types, cross-app/folder imports, `TODO` markers, unsolicited Markdown docs | `bun run lint` | add `const x: any = 1` under `apps/api/src` → lint exits 1 |
| Code comments instead of names/types/tests/docs | `bun run lint` (`no-comments`) | add `// x` under `apps/api/src` → 1; delete → 0 |
| Post HTML written unsanitised | `tests/sanitize.test.ts` + review seam | drop `sanitizePostHtml` from a write path or break allow-list → fail/review flags |
| Upload trusted by declared MIME | `tests/sniff.test.ts` | make `contentMatchesMime` accept mismatched bytes → fail |
| Media URLs baked with absolute origin | `tests/media-url.test.ts` | remove `relativizeMedia` stripping → fail |
| Permission role defaults drift | `tests/permissions.test.ts` | drop `posts.publish` from reviewer → fail |
| Update schema `.partial()` injects create defaults (partial update wipes fields) | `apps/api/tests/schemas.test.ts` | change `postUpdateSchema` back to `postInputSchema.partial()` → fail |
| JSON validation accepting `text/plain` | `apps/api/tests/validation.test.ts` | remove content-type check from `validateJson` → fail |
| User manager editing/deleting admins or higher-permission accounts; deleting authors 500s | `petrik-code-review` seam + manual API check (no route harness) | PUT/DELETE as delegated manager → expect 403/409 |
| Editors locked out of own drafts | `petrik-code-review` seam + manual workflow check (no route harness) | create draft as editor → edit must succeed |
| Seed network/overwrite on every boot | `petrik-code-review` + local boot logs (no DB harness) | second boot logs marker skip; missing seed files make no legacy fetch |
| Secrets or seed snapshots tracked | `bun run secret-scan` + `.githooks/pre-commit` | stage fake `AKIA...` token → exit 1 |
