import { afterEach, describe, expect, test } from "bun:test";
import { getPost } from "../src/lib/api";

const originalFetch = globalThis.fetch;
const originalTimeout = AbortSignal.timeout;

afterEach(() => {
  globalThis.fetch = originalFetch;
  AbortSignal.timeout = originalTimeout;
});

describe("web api client", () => {
  test("applies a three second abort timeout to requests", async () => {
    let timeout: number | undefined;
    let signal: AbortSignal | undefined;
    AbortSignal.timeout = (milliseconds: number) => {
      timeout = milliseconds;
      return originalTimeout(1);
    };
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      signal = init?.signal instanceof AbortSignal ? init.signal : undefined;
      return new Response("null", { status: 404 });
    }) as typeof fetch;

    expect(await getPost("missing")).toBeNull();
    expect(timeout).toBe(3000);
    expect(signal).toBeInstanceOf(AbortSignal);
  });
});
