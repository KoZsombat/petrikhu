# @petrikhu/tsconfig

Shared TypeScript bases for every app and package.

- `base.json`: strict shared compiler options.
- `react.json`: browser/React options on top of `base.json`.

App configs extend these files; keep app-only settings (`types`, `include`, `jsxImportSource`) in the app config.
