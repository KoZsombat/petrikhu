import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

export function composeFileFor(mode: "dev" | "prod"): string {
  return mode === "dev" ? "compose.dev.yaml" : "compose.yaml";
}

export function prodVolumeRemovalError(
  mode: "dev" | "prod",
  args: string[],
): string | undefined {
  if (mode !== "prod" || args[0] !== "down") return undefined;
  const removesVolumes = args.slice(1).some(
    (arg) =>
      arg === "--volumes" ||
      (arg.startsWith("-") &&
        !arg.startsWith("--") &&
        arg.slice(1).includes("v")),
  );
  if (!removesVolumes) return undefined;
  return "Refusing to remove volumes with APP_ENV=prod: `down -v`/`--volumes` deletes the PostgreSQL data volume. Run `bun run compose down` without volume removal or restore from backup.";
}

export function resolveAppEnv(envValue = process.env.APP_ENV, fileText?: string): "dev" | "prod" {
  const raw = envValue?.trim() || readEnvFile(fileText) || "dev";
  if (raw !== "dev" && raw !== "prod") {
    throw new Error(`APP_ENV must be "dev" or "prod", got "${raw}"`);
  }
  return raw;
}

function readEnvFile(fileText?: string): string | undefined {
  const text = fileText ?? (existsSync(".env") ? readFileSync(".env", "utf8") : "");
  for (const line of text.split("\n")) {
    const match = /^\s*APP_ENV\s*=\s*(.*?)\s*(?:#.*)?$/.exec(line);
    if (match) return match[1].trim().replace(/^['"]|['"]$/g, "");
  }
  return undefined;
}

function main(): never {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error("usage: bun run compose <up|down|config|logs|build|ps> [args...]");
    process.exit(1);
  }
  let mode: "dev" | "prod";
  try {
    mode = resolveAppEnv();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
  const volumeError = prodVolumeRemovalError(mode, args);
  if (volumeError) {
    console.error(volumeError);
    process.exit(1);
  }
  const devPlaceholders = {
    SITE_ORIGIN: "http://localhost:3003",
    ADMIN_ORIGIN: "http://localhost:3002",
    POSTGRES_USER: "app",
    POSTGRES_PASSWORD: "app",
    POSTGRES_DB: "app",
    BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
    ADMIN_EMAIL: "admin@petrik.hu",
    ADMIN_PASSWORD: "PetrikAdmin2026!",
    CLOUDFLARE_TUNNEL_TOKEN: "dev-placeholder",
  };
  const result = spawnSync(
    "docker",
    ["compose", "-f", composeFileFor(mode), ...args],
    {
      stdio: "inherit",
      env: {
        ...(mode === "dev" ? devPlaceholders : {}),
        ...process.env,
        APP_ENV: mode,
      },
    },
  );
  process.exit(result.status ?? 1);
}

if (import.meta.main) main();
