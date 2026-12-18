# @petrikhu/ui

The one component library used by both apps:

- React admin imports components directly.
- Astro site renders the same React components through `@astrojs/react`.

Components: `Button`, `Input`, `Select`, `Textarea`, `Field` / `FieldError`, `FormError`, `Badge`, `Panel`, `PageHeader`, `Dialog`.
Shared design tokens and fonts live in `src/theme.css`; import them from an app CSS file with `@import "@petrikhu/ui/theme.css";` and add an `@source` pointing at `packages/ui/src` so Tailwind sees the classes.

```tsx
import { Button, Panel, PageHeader } from "@petrikhu/ui";
```

Add a new shared component only when both apps need it; keep one-off admin/web markup in the app. No raw hex colours outside `src/theme.css`.

Run `bun run --cwd packages/ui test` and `bun run --cwd packages/ui typecheck` after edits.
