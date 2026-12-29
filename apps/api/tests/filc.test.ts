import { describe, expect, test } from "bun:test";
import {
  createFilcRoomCounts,
  FILC_FAILURE_BACKOFF_MS,
  FILC_TIMEOUT_MS,
} from "../src/lib/filc";

const roomResponses = (procedure: string) => {
  const items =
    procedure === "navigator/classrooms/list"
      ? [
          { type_id: "classroom" },
          { type_id: "classroom" },
          { type_id: "lab" },
        ]
      : [
          { id: "classroom", name: "Tanterem" },
          { id: "lab", name: "Laboratórium" },
        ];
  return new Response(JSON.stringify({ json: { items } }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
};

describe("filc room counts", () => {
  test("caps the upstream timeout at one second and uses a bounded backoff", () => {
    expect(FILC_TIMEOUT_MS).toBeLessThanOrEqual(1_000);
    expect(FILC_FAILURE_BACKOFF_MS).toBeGreaterThanOrEqual(30_000);
    expect(FILC_FAILURE_BACKOFF_MS).toBeLessThanOrEqual(60_000);
  });

  test("returns counted rooms and serves the cached value within the ttl", async () => {
    let calls = 0;
    const getCounts = createFilcRoomCounts({
      apiUrl: "https://filc.test/api",
      now: () => 0,
      fetchImpl: async (input) => {
        calls += 1;
        return roomResponses(input.split("/rpc/")[1] ?? "");
      },
    });

    expect(await getCounts()).toEqual({ classrooms: 2, labs: 1 });
    expect(await getCounts()).toEqual({ classrooms: 2, labs: 1 });
    expect(calls).toBe(2);
  });

  test("shares one in-flight refresh between concurrent callers", async () => {
    let calls = 0;
    const { promise: gate, resolve } = Promise.withResolvers<void>();
    const getCounts = createFilcRoomCounts({
      apiUrl: "https://filc.test/api",
      now: () => 0,
      fetchImpl: async (input) => {
        calls += 1;
        if (calls <= 2) await gate;
        return roomResponses(input.split("/rpc/")[1] ?? "");
      },
    });

    const first = getCounts();
    const second = getCounts();
    expect(calls).toBe(2);
    resolve();
    const [firstResult, secondResult] = await Promise.all([first, second]);
    expect(firstResult).toEqual({ classrooms: 2, labs: 1 });
    expect(secondResult).toEqual(firstResult);
    expect(calls).toBe(2);
  });

  test("backs off after a failure instead of retrying on every request", async () => {
    let calls = 0;
    let now = 0;
    const getCounts = createFilcRoomCounts({
      apiUrl: "https://filc.test/api",
      now: () => now,
      fetchImpl: async () => {
        calls += 1;
        return new Response("upstream down", { status: 503 });
      },
    });

    expect(await getCounts()).toBeNull();
    expect(calls).toBe(2);

    now += FILC_FAILURE_BACKOFF_MS - 1;
    expect(await getCounts()).toBeNull();
    expect(calls).toBe(2);

    now += 1;
    expect(await getCounts()).toBeNull();
    expect(calls).toBe(4);
  });

  test("recovers after the failure backoff expires", async () => {
    let calls = 0;
    let now = 0;
    let failing = true;
    const getCounts = createFilcRoomCounts({
      apiUrl: "https://filc.test/api",
      now: () => now,
      fetchImpl: async (input) => {
        calls += 1;
        if (failing) return new Response("upstream down", { status: 503 });
        return roomResponses(input.split("/rpc/")[1] ?? "");
      },
    });

    expect(await getCounts()).toBeNull();
    expect(calls).toBe(2);

    now += FILC_FAILURE_BACKOFF_MS;
    failing = false;
    expect(await getCounts()).toEqual({ classrooms: 2, labs: 1 });
    expect(calls).toBe(4);
  });

  test("falls back to the stale last-good value on error", async () => {
    let calls = 0;
    let now = 0;
    let failing = false;
    const getCounts = createFilcRoomCounts({
      apiUrl: "https://filc.test/api",
      now: () => now,
      fetchImpl: async (input) => {
        calls += 1;
        if (failing) return new Response("upstream down", { status: 503 });
        return roomResponses(input.split("/rpc/")[1] ?? "");
      },
    });

    expect(await getCounts()).toEqual({ classrooms: 2, labs: 1 });
    expect(calls).toBe(2);

    now = 10 * 60 * 1000;
    failing = true;
    expect(await getCounts()).toEqual({ classrooms: 2, labs: 1 });
    expect(calls).toBe(4);

    now += 1;
    expect(await getCounts()).toEqual({ classrooms: 2, labs: 1 });
    expect(calls).toBe(4);
  });
});
