export const LEGACY_BASE = (
  process.env.LEGACY_MEDIA_BASE_URL ?? "https://petrik.hu"
).replace(/\/+$/, "");

const SEED_USER_AGENT = "petrikhu-seed/1.0";

export const legacyFetch = (
  path: string,
  timeoutMs: number,
  headers: Record<string, string> = {},
) =>
  fetch(`${LEGACY_BASE}${path}`, {
    headers: { "user-agent": SEED_USER_AGENT, ...headers },
    signal: AbortSignal.timeout(timeoutMs),
  });

export async function updateInBatches<T>(
  updates: T[],
  run: (payload: string) => Promise<unknown>,
): Promise<void> {
  for (let index = 0; index < updates.length; index += 100) {
    await run(JSON.stringify(updates.slice(index, index + 100)));
  }
}
