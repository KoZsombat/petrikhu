import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { deleteOr404 } from "../src/lib/http";

describe("deleteOr404", () => {
  test("returns 404 JSON message when nothing was deleted", async () => {
    const app = new Hono();
    app.delete("/items/:id", (c) =>
      deleteOr404(c, async () => [], "Item not found"),
    );

    const response = await app.request("/items/1", { method: "DELETE" });

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Item not found" });
  });

  test("returns empty 204 when a row was deleted", async () => {
    const app = new Hono();
    app.delete("/items/:id", (c) =>
      deleteOr404(c, async () => [{ id: c.req.param("id") }], "Item not found"),
    );

    const response = await app.request("/items/1", { method: "DELETE" });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });
});
