import { describe, expect, test } from "bun:test";
import { updateInBatches } from "../src/db/seed-utils";

describe("updateInBatches", () => {
  test("splits updates into 100-item JSON payloads in order", async () => {
    const updates = Array.from({ length: 205 }, (_, id) => ({ id }));
    const payloads: string[] = [];

    await updateInBatches(updates, async (payload) => {
      payloads.push(payload);
    });

    expect(payloads.length).toBe(3);
    expect(JSON.parse(payloads[0] ?? "[]")).toEqual(updates.slice(0, 100));
    expect(JSON.parse(payloads[1] ?? "[]")).toEqual(updates.slice(100, 200));
    expect(JSON.parse(payloads[2] ?? "[]")).toEqual(updates.slice(200));
  });

  test("does not run for empty updates", async () => {
    let calls = 0;

    await updateInBatches([], async () => {
      calls += 1;
    });

    expect(calls).toBe(0);
  });

  test("awaits each batch before starting the next", async () => {
    const started: number[] = [];
    const { promise: firstBatch, resolve: releaseFirst } = Promise.withResolvers<void>();

    const run = updateInBatches(
      Array.from({ length: 200 }, (_, id) => ({ id })),
      async (payload) => {
        started.push(JSON.parse(payload)[0].id);
        if (started.length === 1) await firstBatch;
      },
    );

    expect(started).toEqual([0]);
    releaseFirst();
    await run;
    expect(started).toEqual([0, 100]);
  });
});
