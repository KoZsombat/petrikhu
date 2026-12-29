import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const checks: { name: string; ok: boolean; detail: string }[] = [];
const check = (name: string, ok: boolean, detail = "") => checks.push({ name, ok, detail });

try {
  const bunVersion = execFileSync("bun", ["--version"], { encoding: "utf8" }).trim();
  const [bunMajor = 0, bunMinor = 0] = bunVersion.split(".").map(Number);
  check("bun", bunMajor > 1 || (bunMajor === 1 && bunMinor >= 4), `v${bunVersion}`);
} catch {
  check("bun", false, "not found (install Bun 1.4+)");
}

try {
  const nodeVersion = execFileSync("node", ["--version"], { encoding: "utf8" }).trim();
  check("node", Number(nodeVersion.replace("v", "").split(".")[0]) >= 22, nodeVersion);
} catch {
  check("node", false, "not found (Node 22+ for apps/web runtime)");
}

check("dependencies", existsSync("node_modules/bun.lock") || existsSync("bun.lock"), "bun.lock present");
check("git", existsSync(".git"), ".git present");

try {
  const hooksPath = execFileSync("git", ["config", "--get", "core.hooksPath"], { encoding: "utf8" }).trim();
  check("git hooks", hooksPath === ".githooks", hooksPath || "not set (run bun run setup)");
} catch {
  check("git hooks", false, "not set (run bun run setup)");
}

const required = [
  "AGENTS.md",
  "README.md",
  "compose.yaml",
  "docs/feature-map.md",
  "docs/operations.md",
  "scripts/compose.ts",
  "scripts/backup.ts",
  "scripts/lint.ts",
  "scripts/verify.ts",
  "scripts/secret-scan.ts",
  "scripts/smoke.ts",
  "scripts/bootstrap.ts",
  "scripts/check-feature-map.sh",
  "verify.sh",
  ".dockerignore",
  "apps/admin/nginx.conf",
  "turbo.json",
  ".agents/skills/create-petrikhu-web-page/SKILL.md",
  ".agents/skills/edit-petrikhu-api/SKILL.md",
  ".agents/skills/edit-petrikhu-admin/SKILL.md",
  ".agents/skills/edit-petrikhu-shared-packages/SKILL.md",
  ".agents/skills/edit-petrikhu-database-seed/SKILL.md",
  ".agents/skills/add-petrikhu-tests-lint-gates/SKILL.md",
  ".agents/skills/review-petrikhu-changes/SKILL.md",
  ".agents/skills/check-petrikhu-pre-prod/SKILL.md",
  ".agents/skills/verify-petrikhu-live-stack/SKILL.md",
  ".agents/skills/audit-petrikhu-security/SKILL.md",
  ".agents/skills/audit-petrikhu-a11y-seo/SKILL.md",
  ".agents/skills/simplify-petrikhu-code/SKILL.md",
  ".githooks/pre-commit",
  ".githooks/pre-push",
  ".github/workflows/ci.yml",
];
for (const path of required) check(`file ${path}`, existsSync(path));

for (const app of ["api", "admin", "web"]) {
  check(`app ${app}`, existsSync(`apps/${app}/package.json`) && existsSync(`apps/${app}/src`));
}
for (const pkg of ["contracts", "ui", "tsconfig", "assets"]) {
  check(
    `package ${pkg}`,
    existsSync(`packages/${pkg}/package.json`) &&
      (existsSync(`packages/${pkg}/src`) || existsSync(`packages/${pkg}/base.json`)),
  );
}
check("turbo", existsSync("node_modules/.bin/turbo"), "turbo installed via bun install");
check("env template", existsSync(".env.example"), "root .env.example (never commit .env)");

const failed = checks.filter((c) => !c.ok);
for (const c of checks) console.log(`${c.ok ? "ok  " : "FAIL"} ${c.name}${c.detail ? ` (${c.detail})` : ""}`);
if (failed.length > 0) {
  console.log(`\ndoctor: ${failed.length} failed check(s)`);
  process.exit(1);
}
console.log(`\ndoctor: OK (${checks.length} checks)`);
