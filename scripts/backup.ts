import { spawn } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { composeFileFor, resolveAppEnv } from "./compose";

export function backupPath(date = new Date()): string {
  const timestamp = date.toISOString().replace(/[:.]/g, "-");
  return join("backups", `petrik-${timestamp}.dump`);
}

async function main(): Promise<void> {
  let mode: "dev" | "prod";
  try {
    mode = resolveAppEnv();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }

  const directory = "backups";
  const target = backupPath();
  mkdirSync(directory, { recursive: true });

  const child = spawn(
    "docker",
    [
      "compose",
      "-f",
      composeFileFor(mode),
      "exec",
      "-T",
      "db",
      "sh",
      "-c",
      'pg_dump -Fc --username="$POSTGRES_USER" --dbname="$POSTGRES_DB"',
    ],
    { stdio: ["ignore", "pipe", "inherit"] },
  );

  const { promise: exited, resolve: resolveExit } = Promise.withResolvers<number>();
  child.on("error", () => resolveExit(1));
  child.on("close", (code) => resolveExit(code ?? 1));

  let writeFailed = false;
  const written = pipeline(child.stdout, createWriteStream(target)).catch(() => {
    writeFailed = true;
  });

  const code = await exited;
  await written;

  if (code !== 0 || writeFailed || !existsSync(target)) {
    if (existsSync(target)) unlinkSync(target);
    console.error("backup: pg_dump failed; no dump written");
    process.exit(1);
  }

  console.log(`backup: wrote ${target}`);
}

if (import.meta.main) {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
