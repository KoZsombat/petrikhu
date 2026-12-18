import { describe, expect, test } from "bun:test";
import {
  ALL_PERMISSIONS,
  PERMISSION_CATALOG,
  ROLE_PERMISSIONS,
  ROLES,
  effectivePermissions,
  isPermission,
  isRole,
} from "../src/index";

describe("contracts permissions", () => {
  test("catalog keys are unique and exposed in ALL_PERMISSIONS", () => {
    const keys = PERMISSION_CATALOG.map((entry) => entry.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(ALL_PERMISSIONS).toEqual(keys);
    expect(keys).toContain("users.permissions");
  });

  test("roles and permissions are guarded", () => {
    expect(ROLES).toEqual(["admin", "editor", "reviewer", "author", "inactive"]);
    expect(isRole("editor")).toBe(true);
    expect(isRole("owner")).toBe(false);
    expect(isPermission("posts.publish")).toBe(true);
    expect(isPermission("posts.unknown")).toBe(false);
  });

  test("role permissions match the RBAC matrix", () => {
    expect(effectivePermissions("admin")).toEqual(new Set(ALL_PERMISSIONS));
    expect([...effectivePermissions("author")].sort()).toEqual([
      ...ROLE_PERMISSIONS.author,
    ].sort());
    expect(effectivePermissions("author").has("posts.publish")).toBe(false);
    expect(effectivePermissions("reviewer").has("posts.review")).toBe(true);
    expect(effectivePermissions("reviewer").has("posts.publish")).toBe(true);
    expect([...effectivePermissions("inactive")]).toEqual([]);
  });

  test("extra permissions ignore unknown keys", () => {
    const perms = effectivePermissions("author", [
      "posts.view",
      "not.a.permission",
      "posts.publish",
    ]);
    expect(perms.has("posts.view")).toBe(true);
    expect(perms.has("posts.publish")).toBe(true);
    expect(perms.has("not.a.permission" as never)).toBe(false);
  });
});
