import { z } from "zod";
import { boolEnv, optionalTrimmed } from "./env-helpers";

const INSECURE_SECRET = "dev-only-secret-change-me-0123456789abcdef";
const INSECURE_PASSWORD = "PetrikAdmin2026!";

function isPublicHttpsUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase().replace(/^\[(.*)\]$/, "$1");
  if (
    host === "localhost" ||
    host === "::1" ||
    host.startsWith("127.") ||
    host.endsWith(".local")
  ) {
    return false;
  }
  return true;
}

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .default("postgres://app:app@localhost:5432/app"),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url().default("http://localhost:3001"),
  PORT: z.coerce.number().int().positive().default(3001),
  ADMIN_ORIGIN: z
    .string()
    .default("http://localhost:3002,http://localhost:5173"),
  ADMIN_EMAIL: z.email().default("admin@petrik.hu"),
  ADMIN_PASSWORD: z.string().min(8).default(INSECURE_PASSWORD),
  ADMIN_RESET_PASSWORD: boolEnv("false"),
  TRUST_PROXY: boolEnv("false"),
  PUBLIC_SITE_URL: z.url().default("http://localhost:4321"),
  RESEND_API_KEY: optionalTrimmed,
  MAIL_FROM: optionalTrimmed,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment variables:\n",
    z.prettifyError(parsed.error),
  );
  process.exit(1);
}

if (process.env.NODE_ENV === "production") {
  const problems: string[] = [];

  if (parsed.data.BETTER_AUTH_SECRET === INSECURE_SECRET) {
    problems.push(
      "BETTER_AUTH_SECRET is the development default. Set a random value (openssl rand -base64 32).",
    );
  }

  if (parsed.data.ADMIN_PASSWORD === INSECURE_PASSWORD) {
    problems.push(
      "ADMIN_PASSWORD is the development default. Set a unique password (or change it in the admin UI afterwards).",
    );
  }

  const adminOrigins = parsed.data.ADMIN_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (adminOrigins.length === 0) {
    problems.push("ADMIN_ORIGIN must contain at least one https:// origin.");
  }

  for (const origin of adminOrigins) {
    if (!isPublicHttpsUrl(origin)) {
      problems.push(
        `ADMIN_ORIGIN entry "${origin}" must be an https:// origin on a public host (not localhost, 127.*, ::1 or .local).`,
      );
    }
  }

  if (!isPublicHttpsUrl(parsed.data.PUBLIC_SITE_URL)) {
    problems.push(
      `PUBLIC_SITE_URL must be an https:// origin on a public host (got "${parsed.data.PUBLIC_SITE_URL}").`,
    );
  }

  if (!isPublicHttpsUrl(parsed.data.BETTER_AUTH_URL)) {
    problems.push(
      `BETTER_AUTH_URL must be an https:// origin on a public host (got "${parsed.data.BETTER_AUTH_URL}").`,
    );
  }

  if (!adminOrigins.includes(parsed.data.BETTER_AUTH_URL.trim())) {
    problems.push(
      `BETTER_AUTH_URL must equal one ADMIN_ORIGIN entry (got "${parsed.data.BETTER_AUTH_URL}").`,
    );
  }

  if (problems.length > 0) {
    console.error(
      `Refusing to start in production:\n${problems.map((line) => `- ${line}`).join("\n")}`,
    );
    process.exit(1);
  }
}

export const env = {
  ...parsed.data,
  adminOrigins: parsed.data.ADMIN_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};
