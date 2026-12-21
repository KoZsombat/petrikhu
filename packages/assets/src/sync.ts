import { cpSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export function listFiles(dir: string, base = ""): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...listFiles(join(dir, entry.name), rel));
    else if (entry.isFile()) files.push(rel);
  }
  return files.sort();
}

export function syncAssets(root: string): number {
  const source = join(root, "packages/assets/public");
  const files = listFiles(source);
  for (const target of [
    join(root, "apps/admin/public"),
    join(root, "apps/web/public"),
  ]) {
    for (const file of files) {
      const to = join(target, file);
      mkdirSync(dirname(to), { recursive: true });
      cpSync(join(source, file), to);
    }
  }
  return files.length;
}

if (import.meta.main) {
  const count = syncAssets(resolve(import.meta.dir, "../../.."));
  console.log(`assets: synced ${count} shared files`);
}
