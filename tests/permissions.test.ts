import { describe, expect, test } from "bun:test";
import {
  ALL_PERMISSIONS,
  effectivePermissions,
  isPermission,
  isRole,
  ROLE_PERMISSIONS,
  ROLES,
} from "../apps/api/src/permissions";

describe("permission model", () => {
  test("admin gets every permission without extra rows", () => {
    expect([...effectivePermissions("admin")].sort()).toEqual([...ALL_PERMISSIONS].sort());
  });

  test("inactive has no permissions even with extras only if valid", () => {
    expect([...effectivePermissions("inactive")]).toEqual([]);
    expect([...effectivePermissions("inactive", ["posts.view"])]).toEqual(["posts.view"]);
  });

  test("author role defaults", () => {
    expect(effectivePermissions("author").has("posts.create")).toBe(true);
    expect(effectivePermissions("author").has("posts.publish")).toBe(false);
    expect(effectivePermissions("author").has("users.manage")).toBe(false);
  });

  test("reviewer carries publish because approval publishes", () => {
    expect(ROLE_PERMISSIONS.reviewer).toContain("posts.review");
    expect(ROLE_PERMISSIONS.reviewer).toContain("posts.publish");
  });

  test("invalid extra permission keys are ignored", () => {
    const perms = effectivePermissions("author", ["not.a.permission", "posts.view"]);
    expect(perms.has("posts.view")).toBe(true);
    expect(perms.has("not.a.permission" as never)).toBe(false);
  });

  test("type guards reject unknown values", () => {
    expect(isPermission("posts.update")).toBe(true);
    expect(isPermission("root")).toBe(false);
    expect(isRole("editor")).toBe(true);
    expect(isRole("owner")).toBe(false);
    expect(ROLES).toEqual(["admin", "editor", "reviewer", "author", "inactive"]);
  });
});
