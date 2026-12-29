import { describe, expect, test } from "bun:test";
import { missingCategoryRows, updateInBatches } from "../src/db/seed-utils";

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

describe("missingCategoryRows", () => {
  test("adds missing secondary-only categories after the existing order", () => {
    const rows = missingCategoryRows(
      ["Hírek", "Sport", "Diákélet", "Sport"],
      [
        { id: "hirek", slug: "hirek", title: "Hírek" },
        { id: "sport", slug: "sport", title: "Sport" },
      ],
      5,
    );

    expect(rows).toEqual([
      { id: "diakelet", slug: "diakelet", title: "Diákélet", sortOrder: 5 },
    ]);
  });

  test("resolves slug and id collisions with a numeric suffix", () => {
    const rows = missingCategoryRows(
      ["Diákélet"],
      [{ id: "diakelet", slug: "diakelet", title: "Más kategória" }],
      3,
    );

    expect(rows).toEqual([
      {
        id: "diakelet-2",
        slug: "diakelet-2",
        title: "Diákélet",
        sortOrder: 3,
      },
    ]);
  });

  test("skips empty titles and already-known category names", () => {
    const rows = missingCategoryRows(
      ["", "Sport", "Sport"],
      [{ id: "sport", slug: "sport", title: "Sport" }],
      0,
    );

    expect(rows).toEqual([]);
  });
});
