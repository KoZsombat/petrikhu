import { afterEach, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const repoRoot = resolve(import.meta.dir, "../../..");
const lintScript = join(repoRoot, "scripts/lint.ts");
const secretScript = join(repoRoot, "scripts/secret-scan.ts");
const bun = process.execPath;
const awsKey = "AKIA" + "ABCDEFGHIJKLMNOP";
const tempRoots: string[] = [];

function tempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempRoots.push(dir);
  return dir;
}

function run(command: string, args: string[], cwd: string) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

function git(cwd: string, args: string[]): string {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${result.stdout}${result.stderr}`);
  return result.stdout;
}

function initRepo(): string {
  const dir = tempDir("petrikhu-secret-");
  git(dir, ["init", "-q"]);
  git(dir, ["config", "user.email", "test@example.com"]);
  git(dir, ["config", "user.name", "Test"]);
  return dir;
}

function secretScan(cwd: string, staged = false) {
  return run(bun, staged ? [secretScript, "--staged"] : [secretScript], cwd);
}

afterEach(() => {
  for (const dir of tempRoots.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("lint root resolution", () => {
  test("scans repo root when invoked from a workspace cwd", () => {
    const root = tempDir("petrikhu-lint-");
    mkdirSync(join(root, "scripts"), { recursive: true });
    mkdirSync(join(root, "packages/tsconfig"), { recursive: true });
    mkdirSync(join(root, "apps/api/src"), { recursive: true });
    writeFileSync(join(root, "scripts/lint.ts"), readFileSync(lintScript, "utf8"));
    writeFileSync(join(root, "apps/api/src/bad.ts"), 'export const marker = "TODO";\n');
    const result = run(bun, [join(root, "scripts/lint.ts")], join(root, "packages/tsconfig"));
    expect(result.status).toBe(1);
    expect(result.output).toContain("apps/api/src/bad.ts:1 [no-placeholder]");
  });
});

describe("secret-scan index reads", () => {
  test("working mode flags tracked worktree secrets while staged mode trusts the index", () => {
    const dir = initRepo();
    writeFileSync(join(dir, "safe.txt"), "nothing secret here\n");
    git(dir, ["add", "safe.txt"]);
    git(dir, ["commit", "-q", "-m", "safe"]);
    writeFileSync(join(dir, "safe.txt"), "staged safe content\n");
    git(dir, ["add", "safe.txt"]);
    writeFileSync(join(dir, "safe.txt"), `token=${awsKey}\n`);
    const staged = secretScan(dir, true);
    expect(staged.status).toBe(0);
    expect(staged.output).toContain("secret-scan: OK");
    const working = secretScan(dir);
    expect(working.status).toBe(1);
    expect(working.output).toContain("secret-scan: safe.txt:1: possible AWS access key");
  });

  test("staged mode flags a staged secret after it is removed from the worktree", () => {
    const dir = initRepo();
    writeFileSync(join(dir, "leak.txt"), `token=${awsKey}\n`);
    git(dir, ["add", "leak.txt"]);
    unlinkSync(join(dir, "leak.txt"));
    const result = secretScan(dir, true);
    expect(result.status).toBe(1);
    expect(result.output).toContain("secret-scan: leak.txt:1: possible AWS access key");
  });

  test("staged mode detects new forbidden paths removed from the worktree", () => {
    const dir = initRepo();
    writeFileSync(join(dir, ".env"), "SAFE=1\n");
    git(dir, ["add", ".env"]);
    unlinkSync(join(dir, ".env"));
    const result = secretScan(dir, true);
    expect(result.status).toBe(1);
    expect(result.output).toContain("secret-scan: .env: forbidden credential/seed path is tracked");
  });

  test("staged mode scans renamed blobs", () => {
    const dir = initRepo();
    writeFileSync(join(dir, "old.txt"), `token=${awsKey}\n`);
    git(dir, ["add", "old.txt"]);
    git(dir, ["commit", "-q", "-m", "seed"]);
    git(dir, ["mv", "old.txt", "renamed.txt"]);
    const result = secretScan(dir, true);
    expect(result.status).toBe(1);
    expect(result.output).toContain("secret-scan: renamed.txt:1: possible AWS access key");
  });

  test("staged mode flags staged secrets present in the worktree", () => {
    const dir = initRepo();
    writeFileSync(join(dir, "plain.txt"), `token=${awsKey}\n`);
    git(dir, ["add", "plain.txt"]);
    const staged = secretScan(dir, true);
    expect(staged.status).toBe(1);
    expect(staged.output).toContain("secret-scan: plain.txt:1: possible AWS access key");
    const working = secretScan(dir);
    expect(working.status).toBe(1);
    expect(working.output).toContain("secret-scan: plain.txt:1: possible AWS access key");
  });

  test("staged mode skips deleted, binary and large files", () => {
    const dir = initRepo();
    writeFileSync(join(dir, "deleted.txt"), `token=${awsKey}\n`);
    git(dir, ["add", "deleted.txt"]);
    git(dir, ["commit", "-q", "-m", "seed"]);
    unlinkSync(join(dir, "deleted.txt"));
    git(dir, ["add", "-A"]);
    writeFileSync(join(dir, "binary.bin"), Buffer.from(`\u0000${awsKey}`));
    writeFileSync(join(dir, "large.txt"), `token=${awsKey}\n${"x".repeat(1_000_000)}`);
    git(dir, ["add", "binary.bin", "large.txt"]);
    const result = secretScan(dir, true);
    expect(result.status).toBe(0);
    expect(result.output).toContain("secret-scan: OK");
  });
});
