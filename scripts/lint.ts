/**
 * Repo linter: zero-dependency static checks for the conventions that matter.
 * Every message states why the rule exists and the approved alternative.
 * Run: bun run lint
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";

type Finding = { rule: string; file: string; line: number; message: string; fix: string };

const ROOT = process.cwd();
const SKIP_DIRS = new Set(["node_modules", "dist", ".astro", ".git", "seed"]);

function listFiles(dir: string, filter: (rel: string, name: string) => boolean, out: string[] = []): string[] {
  let dirents: { name: string; isDirectory(): boolean }[];
  try {
    dirents = readdirSync(join(ROOT, dir), { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of dirents) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const rel = dir === "." ? entry.name : posix.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(rel, filter, out);
    else if (filter(rel, entry.name)) out.push(rel);
  }
  return out;
}

function lineAt(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}

function scanText(
  file: string,
  regex: RegExp,
  rule: string,
  message: string,
  fix: string,
  findings: Finding[],
) {
  const text = readFileSync(join(ROOT, file), "utf8");
  regex.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text))) {
    findings.push({ rule, file, line: lineAt(text, match.index), message: message.replace("$0", match[0]), fix });
    if (match.index === regex.lastIndex) regex.lastIndex++;
  }
}

function main() {
  const findings: Finding[] = [];

  // 1. Public-site styling: token colours only (hero overlay + theme tokens excepted).
  const webSource = listFiles("apps/web/src", (rel) => /\.(astro|tsx?|jsx?|mjs)$/.test(rel));
  for (const file of webSource) {
    if (file === "apps/web/src/styles/theme.css") continue;
    if (file.endsWith("components/home/Hero.astro") || file.endsWith("layouts/Layout.astro")) continue;
    scanText(
      file,
      /#[0-9a-fA-F]{3,8}\b/g,
      "web/no-raw-hex",
      "raw colour $0 bypasses the design tokens",
      "use a petrik* token from src/styles/theme.css or add the token to theme.css",
      findings,
    );
  }

  // 2. Sections: only petrikcream/petrikbg backgrounds, and global CSS owns vertical padding.
  for (const file of webSource.filter((f) => f.endsWith(".astro"))) {
    if (file.endsWith("components/home/Hero.astro")) continue;
    const text = readFileSync(join(ROOT, file), "utf8");
    const section = /<section\b[^>]*>/gs;
    let m: RegExpExecArray | null;
    while ((m = section.exec(text))) {
      const tag = m[0];
      const line = lineAt(text, m.index);
      const bg = new RegExp("\\bbg-[^\\s\"'`}]+", "g");
      let b: RegExpExecArray | null;
      while ((b = bg.exec(tag))) {
        const token = b[0];
        if (token === "bg-petrikcream" || token === "bg-petrikbg") continue;
        if (token.startsWith("bg-clip-") || token === "bg-transparent") continue;
        findings.push({
          rule: "web/section-background",
          file,
          line,
          message: `section uses ${token}; only bg-petrikcream or bg-petrikbg is allowed on <section>`,
          fix: "replace with bg-petrikcream or bg-petrikbg (or remove the background class and inherit)",
        });
      }
      const pad = /\bpy-\S+/.exec(tag);
      if (pad) {
        findings.push({
          rule: "web/no-section-padding",
          file,
          line,
          message: `section sets ${pad[0]}; global CSS owns section rhythm`,
          fix: "remove the py-* class; adjust main section padding in globals.css if needed",
        });
      }
    }
  }

  // 3. Card contract: card panels use the one documented recipe.
  for (const file of [...webSource.filter((f) => /\.(astro|tsx?)$/.test(f))]) {
    const text = readFileSync(join(ROOT, file), "utf8");
    text.split("\n").forEach((lineText, index) => {
      if (/\bbg-petrikcard\b/.test(lineText) && /\brounded-lg\b/.test(lineText)) {
        findings.push({
          rule: "web/card-contract",
          file,
          line: index + 1,
          message: "card panel mixes bg-petrikcard with rounded-lg",
          fix: "use the card contract: rounded-xl border border-petrikline bg-petrikcard",
        });
      }
    });
  }

  // 4. No `any` in app source.
  const appSource = listFiles("apps", (rel, name) => /\/src\//.test(rel) && /\.(ts|tsx)$/.test(name));
  for (const file of appSource) {
    scanText(
      file,
      /(?::\s*any\b|\bas\s+any\b|<any>|\bany\[\])/g,
      "ts/no-any",
      "type escape $0 weakens the strict compiler checks",
      "type the value properly or use unknown plus a narrowing check",
      findings,
    );
  }

  // 5. Import boundaries between apps and top-level source folders.
  for (const file of listFiles("apps", (rel, name) => /\/src\//.test(rel) && /\.(ts|tsx|astro)$/.test(name))) {
    const app = /^apps\/([^/]+)\/src\//.exec(file)?.[1];
    if (!app) continue;
    const text = readFileSync(join(ROOT, file), "utf8");
    const imports = /(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
    let m: RegExpExecArray | null;
    while ((m = imports.exec(text))) {
      const spec = m[1];
      if (!spec.startsWith(".")) continue;
      const resolved = posix.normalize(posix.join(posix.dirname(file), spec));
      if (!resolved.startsWith(`apps/${app}/src/`)) {
        findings.push({
          rule: "boundary/cross-app",
          file,
          line: lineAt(text, m.index),
          message: `import "${spec}" crosses the app boundary`,
          fix: `keep imports inside apps/${app}/src (move shared code to a package)`,
        });
        continue;
      }
      const fromTop = file.slice(`apps/${app}/src/`.length).split("/")[0] ?? "";
      const toTop = resolved.slice(`apps/${app}/src/`.length).split("/")[0] ?? "";
      const directions: Record<string, Record<string, string[]>> = {
        web: {
          lib: ["components", "layouts", "pages"],
          components: ["pages"],
          layouts: ["pages"],
        },
        admin: {
          lib: ["components", "pages"],
          components: ["pages"],
        },
        api: {
          types: ["routes", "middleware", "db"],
          lib: ["routes"],
        },
      };
      const forbidden = directions[app]?.[fromTop] ?? [];
      if (forbidden.includes(toTop) || (app === "api" && fromTop === "routes" && toTop === "routes" && resolved !== file)) {
        findings.push({
          rule: "boundary/import-direction",
          file,
          line: lineAt(text, m.index),
          message: `${app}/${fromTop} must not import ${app}/${toTop}`,
          fix: `move shared logic down to ${app}/lib or invert the dependency`,
        });
      }
    }
  }

  // 6. No TODO/FIXME/HACK placeholders shipped.
  for (const file of listFiles("apps", (rel, name) => /\/src\//.test(rel) && /\.(ts|tsx|astro|css)$/.test(name))) {
    scanText(
      file,
      /\b(?:TODO|FIXME|HACK)\b/g,
      "no-placeholder",
      "placeholder marker $0 is not allowed",
      "implement it, or file the work in an issue",
      findings,
    );
  }

  // 7. Markdown allowlist: docs stay deliberate.
  const allowRoot = [
    "README.md",
    "AGENTS.md",
    "CREATE.md",
    "deploy.md",
    "todos.md",
    "THIRD_PARTY_NOTICES.md",
  ];
  const markdownFiles = listFiles(".", (rel, name) => name.endsWith(".md"));
  for (const file of markdownFiles) {
    const allowed =
      allowRoot.includes(file) ||
      file.startsWith("docs/") ||
      /^\.agents\/skills\/[^/]+\/SKILL\.md$/.test(file);
    if (!allowed) {
      findings.push({
        rule: "md/allowlist",
        file,
        line: 1,
        message: "unsolicited Markdown file is outside the documentation allowlist",
        fix: "put durable docs under docs/, a skill under .agents/skills/<name>/SKILL.md, or remove the file",
      });
    }
  }

  if (findings.length === 0) {
    console.log("lint: OK (0 findings)");
    return;
  }
  for (const f of findings) {
    console.log(`${f.file}:${f.line} [${f.rule}] ${f.message} -> ${f.fix}`);
  }
  console.log(`\nlint: ${findings.length} finding(s)`);
  process.exit(1);
}

main();
