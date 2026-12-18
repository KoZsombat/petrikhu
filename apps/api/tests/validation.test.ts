import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { z } from "zod";
import { validateJson } from "../src/validation";

describe("validateJson content type", () => {
  const app = new Hono();
  app.post("/json", validateJson(z.object({ name: z.string() })), (c) => c.json(c.req.valid("json")));

  test("accepts application/json", async () => {
    const response = await app.request("/json", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "ok" }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ name: "ok" });
  });

  test("rejects text/plain JSON with 415", async () => {
    const response = await app.request("/json", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ name: "csrf" }),
    });
    expect(response.status).toBe(415);
  });

  test("rejects invalid JSON body with 400", async () => {
    const response = await app.request("/json", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: 123 }),
    });
    expect(response.status).toBe(400);
  });
});
