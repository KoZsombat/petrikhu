/**
 * Single verification command for agents and CI. Run: bun run verify
 * Optional: --docker also validates both compose files (needs Docker + env placeholders).
 */
import { existsSync } from "node:fs";

const docker = process.argv.includes("--docker");

const steps: { name: string; cmd: string[]; env?: Record<string, string> }[] = [
  { name: "lint", cmd: ["bun", "run", "lint"] },
  { name: "tests", cmd: ["bun", "test"] },
  { name: "secret-scan", cmd: ["bun", "run", "secret-scan"] },
  { name: "typecheck", cmd: ["bun", "run", "typecheck"] },
  { name: "build", cmd: ["bun", "run", "build"] },
  { name: "feature-map", cmd: ["bun", "run", "check:features"] },
];

if (docker) {
  steps.push(
    { name: "compose:local", cmd: ["docker", "compose", "config", "--quiet"] },
    {
      name: "compose:prod",
      cmd: ["docker", "compose", "-f", "compose.prod.yaml", "config", "--quiet"],
      env: {
        SITE_ORIGIN: "https://ci.example.com",
        ADMIN_ORIGIN: "https://admin.ci.example.com",
        POSTGRES_USER: "petrik",
        POSTGRES_PASSWORD: "ci-password",
        POSTGRES_DB: "petrik",
        BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
        ADMIN_EMAIL: "admin@example.com",
        ADMIN_PASSWORD: "ci-password-123",
        CLOUDFLARE_TUNNEL_TOKEN: "ci-placeholder",
      },
    },
  );
}

if (!existsSync("docs/feature-map.md")) {
  console.log("verify: docs/feature-map.md is missing (run create-verification-skill)");
  process.exit(1);
}

let failed = 0;
for (const step of steps) {
  const started = Date.now();
  const result = Bun.spawnSync(step.cmd, {
    stdout: "inherit",
    stderr: "inherit",
    env: { ...process.env, ...step.env },
  });
  const ms = Date.now() - started;
  if (result.exitCode === 0) {
    console.log(`\nverify: PASS ${step.name} (${ms}ms)`);
  } else {
    console.log(`\nverify: FAIL ${step.name} (exit ${result.exitCode}, ${ms}ms)`);
    failed++;
  }
}

console.log(`\nverify: ${failed === 0 ? "OK" : `${failed} failed step(s)`}`);
process.exit(failed === 0 ? 0 : 1);
