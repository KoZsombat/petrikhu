# @petrikhu/assets

One tracked copy of files shared by the public site and admin app: fonts, icons, logos and the teacher placeholder.

`bun src/sync.ts` copies `public/` into `apps/admin/public` and `apps/web/public` before dev/build. Those generated copies are gitignored — edit files only in this package.
