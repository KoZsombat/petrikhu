# Mistakes -> gates

Repeated mistake classes and the gate that now prevents them. Add a row only with the gate and
the replay proof that it fails on the bad code and passes on the fix (`retro` skill).

| Mistake class | Gate | Replay proof |
| --- | --- | --- |
| Raw colours, non-standard section backgrounds/padding or `rounded-lg` card panels in `apps/web` | `bun run lint` (`web/*` rules in `scripts/lint.ts`) | add `rounded-lg` next to `bg-petrikcard` in a web component -> lint exits 1 |
| `any` types, cross-app/folder imports, `TODO` markers, unsolicited Markdown docs | `bun run lint` | add `const x: any = 1` under `apps/api/src` -> lint exits 1 |
| Code comments used as excuses instead of names, types, tests or docs | `bun run lint` (`no-comments` rule in `scripts/lint.ts`) | add `// x` under `apps/api/src` -> lint exits 1; delete it -> lint exits 0 |
| Post HTML written unsanitised | `tests/sanitize.test.ts` + review seam | remove `sanitizePostHtml` from a write path or break allow-list -> test fails or review flags |
| Upload content trusted by declared MIME | `tests/sniff.test.ts` | make `contentMatchesMime` accept mismatched bytes -> test fails |
| Media URLs baked with an absolute origin | `tests/media-url.test.ts` | remove `relativizeMedia` stripping -> test fails |
| Permission role defaults drifting | `tests/permissions.test.ts` | drop `posts.publish` from reviewer -> test fails |
| Update schema `.partial()` injecting create defaults (wipes fields on partial update) | `apps/api/tests/schemas.test.ts` | change `postUpdateSchema` back to `postInputSchema.partial()` -> test fails |
| JSON validation accepting `text/plain` CSRF-style posts | `apps/api/tests/validation.test.ts` | remove content-type check from `validateJson` -> test fails |
| User manager editing/deleting admins or higher-permission accounts; deleting authors 500s | `petrik-code-review` seam + manual API check (no route harness yet) | attempt PUT/DELETE as delegated manager; expect 403/409 |
| Editors locked out of own drafts | `petrik-code-review` seam + manual workflow check (no route harness yet) | create draft as editor -> edit must succeed |
| Seed network/overwrite on every boot | `petrik-code-review` + local boot logs (no DB harness yet) | second boot must log marker skip; missing seed files must make no legacy fetch |
| Secrets or seed snapshots tracked | `bun run secret-scan` + `.githooks/pre-commit` | stage a fake `AKIA...` token -> exit 1 |
