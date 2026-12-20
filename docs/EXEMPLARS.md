# Exemplars

Golden files for new work; follow the closest existing pattern instead of inventing a second one.

| Pattern | Golden file | Use for |
| --- | --- | --- |
| API route | `apps/api/src/routes/posts.ts` | route registration, auth/permission checks, validation, transactions, response mapping |
| Shared schema/response | `packages/contracts/src/responses.ts` | canonical Zod response schemas and inferred types used by API, admin and web |
| Shared UI primitive | `packages/ui/src/components/Dialog.tsx` | focus/keyboard behavior, shared React primitives, theme-based classes |
| Web page | `apps/web/src/pages/hirek/index.astro` | page layout, SEO props, data loading, public components |
| Admin page | `apps/admin/src/pages/PostsPage.tsx` | admin forms, dialogs, permission checks, field errors and shared UI usage |
| API test | `apps/api/tests/sanitize.test.ts` | sanitizer/helper/contract unit test style in `apps/api/tests/` |
| Gate script test | `packages/tsconfig/tests/scripts.test.ts` | deterministic replay/fixture tests for scripts and gates |

Related: [`AGENTS.md`](../AGENTS.md) workspace and hard rules; [`docs/CONTEXT.md`](CONTEXT.md)
terms; [`docs/CONSTRAINTS.md`](CONSTRAINTS.md) constraints; [`docs/decisions.md`](decisions.md)
decisions that changed a pattern.
