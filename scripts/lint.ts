import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix, resolve } from "node:path";

type Finding = { rule: string; file: string; line: number; message: string; fix: string };

const ROOT = resolve(import.meta.dir, "..");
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

const REGEX_PREV = "([,=:[!&|?{};<>+-*%/";
const REGEX_WORDS = /^(?:return|case|throw|typeof|void|delete|new|yield|await|in|of|else|do|instanceof)$/;

function blockCommentPositions(text: string): number[] {
  const found: number[] = [];
  let i = text.indexOf("/*");
  while (i !== -1) {
    found.push(i);
    const end = text.indexOf("*/", i + 2);
    i = end === -1 ? -1 : text.indexOf("/*", end + 2);
  }
  return found;
}

function jsCommentPositions(text: string): number[] {
  const found: number[] = [];
  let i = 0;
  let prev = "";

  function template(): void {
    i++;
    while (i < text.length) {
      if (text[i] === "\\") {
        i += 2;
        continue;
      }
      if (text[i] === "`") {
        i++;
        prev = "'";
        return;
      }
      if (text[i] === "$" && text[i + 1] === "{") {
        i += 2;
        code(true);
        continue;
      }
      i++;
    }
    prev = "'";
  }

  function comment(): boolean {
    if (text[i] !== "/") return false;
    if (text[i + 1] === "/") {
      found.push(i);
      i += 2;
      while (i < text.length && text[i] !== "\n") i++;
      prev = "";
      return true;
    }
    if (text[i + 1] === "*") {
      found.push(i);
      const end = text.indexOf("*/", i + 2);
      i = end === -1 ? text.length : end + 2;
      prev = "";
      return true;
    }
    return false;
  }

  function regexAt(): boolean {
    const start = i;
    i++;
    let inClass = false;
    while (i < text.length) {
      const c = text[i];
      if (c === "\\") {
        i += 2;
        continue;
      }
      if (c === "\n") {
        i = start;
        return false;
      }
      if (c === "[") inClass = true;
      else if (c === "]") inClass = false;
      else if (c === "/" && !inClass) {
        i++;
        while (i < text.length && /[a-z]/i.test(text[i])) i++;
        prev = "'";
        return true;
      }
      i++;
    }
    i = start;
    return false;
  }

  function quote(): void {
    const q = text[i];
    const start = i;
    i++;
    while (i < text.length) {
      if (text[i] === "\\") {
        i += 2;
        continue;
      }
      if (text[i] === q) {
        i++;
        prev = "'";
        return;
      }
      if (text[i] === "\n") {
        i = start + 1;
        prev = "'";
        return;
      }
      i++;
    }
    prev = "'";
  }

  function code(untilBrace: boolean): void {
    let depth = 0;
    while (i < text.length) {
      const ch = text[i];
      if (untilBrace && ch === "}" && depth === 0) {
        i++;
        return;
      }
      if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
        i++;
        continue;
      }
      if (ch === "`") {
        template();
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote();
        continue;
      }
      if (comment()) continue;
      if (ch === "/" && (prev === "" || REGEX_PREV.includes(prev)) && regexAt()) continue;
      if (/[A-Za-z0-9_$]/.test(ch)) {
        let j = i;
        while (j < text.length && /[A-Za-z0-9_$]/.test(text[j])) j++;
        prev = REGEX_WORDS.test(text.slice(i, j)) ? "/" : "id";
        i = j;
        continue;
      }
      if (untilBrace) {
        if (ch === "{") depth++;
        else if (ch === "}") depth--;
      }
      prev = ch;
      i++;
    }
  }

  code(false);
  return found;
}

function markupCommentPositions(text: string): number[] {
  const found: number[] = [];
  let html = text.indexOf("<!--");
  while (html !== -1) {
    found.push(html);
    html = text.indexOf("<!--", html + 4);
  }
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (fm) {
    const base = fm[0].indexOf(fm[1]);
    for (const pos of jsCommentPositions(fm[1])) found.push(base + pos);
  }
  for (const [re, scan] of [
    [/<script\b[^>]*>([\s\S]*?)<\/script>/gi, jsCommentPositions],
    [/<style\b[^>]*>([\s\S]*?)<\/style>/gi, blockCommentPositions],
  ] as const) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      const base = m.index + m[0].indexOf(">") + 1;
      for (const pos of scan(m[1])) found.push(base + pos);
    }
  }
  return found;
}

function shellCommentPositions(text: string): number[] {
  const found: number[] = [];
  let offset = 0;
  for (const line of text.split("\n")) {
    if (!line.startsWith("#!")) {
      let quote = "";
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (quote) {
          if (c === "\\" && quote === '"') i++;
          else if (c === quote) quote = "";
          continue;
        }
        if (c === '"' || c === "'") {
          quote = c;
          continue;
        }
        if (c === "#" && (i === 0 || /\s/.test(line[i - 1]))) {
          found.push(offset + i);
          break;
        }
      }
    }
    offset += line.length + 1;
  }
  return found;
}

function checkComments(file: string, findings: Finding[]) {
  const text = readFileSync(join(ROOT, file), "utf8");
  let positions: number[];
  if (file.endsWith(".sh") || file.startsWith(".githooks/")) {
    positions = shellCommentPositions(text);
  } else if (file.endsWith(".css")) {
    positions = blockCommentPositions(text);
  } else if (file.endsWith(".astro") || file.endsWith(".html")) {
    positions = markupCommentPositions(text);
  } else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(file)) {
    positions = jsCommentPositions(text);
  } else {
    positions = [];
    let offset = 0;
    for (const line of text.split("\n")) {
      if (line.trim().startsWith("#") && !line.trim().startsWith("#!")) positions.push(offset + line.indexOf("#"));
      offset += line.length + 1;
    }
  }
  for (const pos of positions) {
    findings.push({
      rule: "no-comments",
      file,
      line: lineAt(text, pos),
      message: "code comment is banned",
      fix: "delete it; put behavior in names/types or the owning doc/skill",
    });
  }
}

function main() {
  const findings: Finding[] = [];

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

  const appSource = listFiles("apps", (rel, name) => /\/src\//.test(rel) && /\.(ts|tsx)$/.test(name));
  const packageSource = listFiles("packages", (rel, name) => /\/src\//.test(rel) && /\.(ts|tsx)$/.test(name));
  for (const file of [...appSource, ...packageSource]) {
    scanText(
      file,
      /(?::\s*any\b|\bas\s+any\b|<any>|\bany\[\])/g,
      "ts/no-any",
      "type escape $0 weakens the strict compiler checks",
      "type the value properly or use unknown plus a narrowing check",
      findings,
    );
  }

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

  const packageCode = listFiles("packages", (rel, name) => /\/src\//.test(rel) && /\.(ts|tsx|astro|css)$/.test(name));
  for (const file of packageCode) {
    const text = readFileSync(join(ROOT, file), "utf8");
    const imports = /(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
    let m: RegExpExecArray | null;
    while ((m = imports.exec(text))) {
      const spec = m[1];
      if (!spec.startsWith(".")) continue;
      const resolved = posix.normalize(posix.join(posix.dirname(file), spec));
      if (/^apps\//.test(resolved) || !resolved.startsWith("packages/")) {
        findings.push({
          rule: "boundary/package",
          file,
          line: lineAt(text, m.index),
          message: `import "${spec}" escapes the package boundary`,
          fix: "import a workspace dependency by package name or keep shared code inside packages/<name>",
        });
      }
    }
  }

  for (const file of [
    ...listFiles("apps", (rel, name) => /\/src\//.test(rel) && /\.(ts|tsx|astro|css)$/.test(name)),
    ...listFiles("packages", (rel, name) => /\/src\//.test(rel) && /\.(ts|tsx|css)$/.test(name)),
  ]) {
    scanText(
      file,
      /\b(?:TODO|FIXME|HACK)\b/g,
      "no-placeholder",
      "placeholder marker $0 is not allowed",
      "implement it, or file the work in an issue",
      findings,
    );
  }

  const configFiles = [
    ".github/workflows/ci.yml",
    ".gitignore",
    ".dockerignore",
    "compose.yaml",
    "compose.dev.yaml",
    "apps/admin/nginx.conf",
    "apps/web/Dockerfile",
    "apps/admin/Dockerfile",
    "apps/api/Dockerfile",
  ].filter((file) => existsSync(join(ROOT, file)));
  const commentFiles = [
    ...listFiles("apps", (_rel, name) => /\.(ts|tsx|js|jsx|mjs|cjs|css|astro|html)$/.test(name)),
    ...listFiles("packages", (_rel, name) => /\.(ts|tsx|js|jsx|mjs|cjs|css|astro|html)$/.test(name)),
    ...listFiles("scripts", (_rel, name) => /\.(ts|js|mjs|sh)$/.test(name)),
    ...listFiles(".githooks", () => true),
    ...configFiles,
  ];
  for (const file of commentFiles) checkComments(file, findings);

  const allowRoot = [
    "README.md",
    "AGENTS.md",
    "todos.md",
    "THIRD_PARTY_NOTICES.md",
  ];
  const markdownFiles = listFiles(".", (rel, name) => name.endsWith(".md"));
  for (const file of markdownFiles) {
    const allowed =
      allowRoot.includes(file) ||
      file.startsWith("docs/") ||
      /^packages\/[^/]+\/README\.md$/.test(file) ||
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
