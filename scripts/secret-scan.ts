import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { basename } from "node:path";

const staged = process.argv.includes("--staged");
const git = (args: string[]) => execFileSync("git", args, { encoding: "utf8" }).split("\n").filter(Boolean);

const files = staged
  ? git(["diff", "--cached", "--name-only", "--diff-filter=ACMRT"])
  : git(["ls-files"]);

const forbiddenName = (file: string) => {
  const name = basename(file);
  if (/^\.env(\..+)?$/.test(name) && !/\.example$/.test(name)) return true;
  if (/^(id_rsa|id_ed25519|id_ecdsa)(\.pub)?$/.test(name)) return true;
  if (/\.(pem|key|p12|pfx)$/i.test(name)) return true;
  if (/^(credentials|\.npmrc|\.netrc)/i.test(name)) return true;
  if (name === "petrik-seed.tgz") return true;
  if (file.startsWith("apps/api/seed/")) return true;
  return false;
};

const patterns: { name: string; regex: RegExp }[] = [
  { name: "private key", regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: "AWS access key", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "GitHub token", regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/ },
  { name: "Slack token", regex: /\bxox[abpr]-[A-Za-z0-9-]{10,}\b/ },
  { name: "real env secret", regex: /^\s*(?:BETTER_AUTH_SECRET|ADMIN_PASSWORD|POSTGRES_PASSWORD|RESEND_API_KEY)\s*=\s*(?!dev-only|change-me|replace|your-|<|$)[^\s#]{8,}/m },
];

const findings: string[] = [];
let scanned = 0;

function readStaged(file: string): { size: number; text: string } | null {
  let size = 0;
  try {
    size = Number(execFileSync("git", ["cat-file", "-s", `:${file}`], { encoding: "utf8" }).trim());
  } catch {
    return null;
  }
  if (!Number.isFinite(size) || size > 1_000_000) return null;
  try {
    const text = execFileSync("git", ["show", `:${file}`], { encoding: "utf8", maxBuffer: 2_000_000 });
    return { size, text };
  } catch {
    return null;
  }
}

for (const file of files) {
  if (forbiddenName(file)) {
    findings.push(`${file}: forbidden credential/seed path is tracked`);
    continue;
  }
  if (/\.(example|sample)$/.test(file) || file === "bun.lock" || file.startsWith(".agents/")) continue;
  let text: string;
  if (staged) {
    const blob = readStaged(file);
    if (!blob) continue;
    text = blob.text;
  } else {
    let size = 0;
    try {
      size = statSync(file).size;
    } catch {
      continue;
    }
    if (size > 1_000_000) continue;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
  }
  if (text.includes("\u0000")) continue;
  scanned++;
  for (const p of patterns) {
    const match = p.regex.exec(text);
    if (match && !match[0].includes("dev-only") && !match[0].includes("change-me")) {
      const line = text.slice(0, match.index).split("\n").length;
      findings.push(`${file}:${line}: possible ${p.name}`);
    }
  }
}

if (findings.length > 0) {
  for (const hit of findings) console.log(`secret-scan: ${hit}`);
  process.exit(1);
}
console.log(`secret-scan: OK (${scanned} files scanned${staged ? ", staged" : ""})`);
