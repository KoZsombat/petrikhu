# @petrikhu/contracts

Single source of truth for data rules shared by every app: Zod input/update schemas, inferred TypeScript types, post statuses, permission constants and API response shapes.

Change a rule here once; the API validates with it and admin/web import the same types.

```ts
import { postInputSchema, permissions, type Post } from "@petrikhu/contracts";
```

Run `bun run --cwd packages/contracts test` and `bun run --cwd packages/contracts typecheck` after edits. Never add app imports or server-only code (`db`, Hono, Drizzle) to this package.
