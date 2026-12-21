import { describe, expect, test } from "bun:test";
import { effectivePermissions } from "@petrikhu/contracts";
import { dbErrorStatus } from "../src/lib/db-errors";
import { boundedOffset, sanitizePostUpdate } from "../src/lib/post-helpers";
import { escapeLikePattern } from "../src/lib/search";

describe("dbErrorStatus", () => {
  test("maps unique violations to 409", () => {
    expect(dbErrorStatus({ name: "PostgresError", code: "23505" })).toBe(409);
  });

  test("maps foreign key violations to 400", () => {
    expect(dbErrorStatus({ name: "PostgresError", code: "23503" })).toBe(400);
  });

  test("walks wrapped drizzle causes", () => {
    const unique = new Error("Failed query", {
      cause: { name: "PostgresError", code: "23505" },
    });
    const foreignKey = { cause: { cause: { code: "23503" } } };
    expect(dbErrorStatus(unique)).toBe(409);
    expect(dbErrorStatus(foreignKey)).toBe(400);
  });

  test("returns null for other errors and non-objects", () => {
    expect(dbErrorStatus({ code: "23502" })).toBeNull();
    expect(dbErrorStatus(new Error("boom"))).toBeNull();
    expect(dbErrorStatus("23505")).toBeNull();
    expect(dbErrorStatus(null)).toBeNull();
    expect(dbErrorStatus(undefined)).toBeNull();
  });

  test("stops on cyclic causes", () => {
    const cyclic: { cause?: unknown } = {};
    cyclic.cause = cyclic;
    expect(dbErrorStatus(cyclic)).toBeNull();
  });
});

describe("post category mutation permission", () => {
  test("posts.review excludes authors and includes editors, reviewers, admins", () => {
    expect(effectivePermissions("author").has("posts.review")).toBe(false);
    expect(effectivePermissions("editor").has("posts.review")).toBe(true);
    expect(effectivePermissions("reviewer").has("posts.review")).toBe(true);
    expect(effectivePermissions("admin").has("posts.review")).toBe(true);
  });
});

describe("escapeLikePattern", () => {
  test("escapes percent, underscore and backslash", () => {
    expect(escapeLikePattern("50%_off\\")).toBe("50\\%\\_off\\\\");
  });

  test("keeps ordinary text unchanged", () => {
    expect(escapeLikePattern("hello world")).toBe("hello world");
  });
});

describe("boundedOffset", () => {
  test("clamps to a non-negative integer within the default bound", () => {
    expect(boundedOffset(0)).toBe(0);
    expect(boundedOffset(-5)).toBe(0);
    expect(boundedOffset(12.9)).toBe(12);
    expect(boundedOffset(25_000)).toBe(10_000);
  });

  test("honors an explicit maximum", () => {
    expect(boundedOffset(50, 20)).toBe(20);
  });
});

describe("sanitizePostUpdate", () => {
  test("leaves contentHtml absent on a content-only update", () => {
    const values = sanitizePostUpdate({ content: "Updated body" });
    expect(values).toEqual({ content: "Updated body" });
    expect("contentHtml" in values).toBe(false);
  });

  test("sanitizes contentHtml when supplied", () => {
    const values = sanitizePostUpdate({
      content: "Updated body",
      contentHtml: '<p onclick="alert(1)">Body</p><script>alert(1)</script>',
    });
    expect(values.contentHtml).not.toContain("<script");
    expect(values.contentHtml).not.toContain("onclick");
    expect(values.contentHtml).toContain("<p>Body</p>");
  });

  test("keeps an explicit null contentHtml", () => {
    const values = sanitizePostUpdate({ contentHtml: null });
    expect(values).toEqual({ contentHtml: null });
    expect("contentHtml" in values).toBe(true);
  });
});
