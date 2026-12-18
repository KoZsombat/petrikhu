import { execFileSync } from "node:child_process";

execFileSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "inherit" });
console.log("setup: core.hooksPath -> .githooks");
const result = Bun.spawnSync(["bun", "run", "doctor"], { stdout: "inherit", stderr: "inherit" });
process.exit(result.exitCode ?? 1);
