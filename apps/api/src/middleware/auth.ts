import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { auth } from "../auth";
import { db } from "../db";
import { userPermissions } from "../db/schema";
import {
  effectivePermissions,
  isRole,
  type Permission,
  type Role,
} from "@petrikhu/contracts";

export const roleOf = (user: unknown): Role => {
  if (user && typeof user === "object" && "role" in user) {
    const role = user.role;
    if (isRole(role)) return role;
  }
  return "inactive";
};

export const permissionsForUser = async (
  userId: string,
  role: Role,
): Promise<Set<Permission>> => {
  if (role === "admin") return effectivePermissions(role);

  const rows = await db
    .select({ permission: userPermissions.permission })
    .from(userPermissions)
    .where(eq(userPermissions.userId, userId));

  return effectivePermissions(
    role,
    rows.map((row) => row.permission),
  );
};

type SessionActor = {
  userId: string;
  name: string;
  role: Role;
  permissions: Set<Permission>;
};

const sessionActor = async (
  headers: Headers,
): Promise<SessionActor | null> => {
  const session = await auth.api.getSession({ headers });
  if (!session) return null;

  const role = roleOf(session.user);
  return {
    userId: session.user.id,
    name: session.user.name,
    role,
    permissions: await permissionsForUser(session.user.id, role),
  };
};

export const actorFrom = (c: Context) => c.get("actor") as SessionActor;

export const requireActor = createMiddleware(async (c, next) => {
  const actor = await sessionActor(c.req.raw.headers);

  if (!actor) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  c.set("actor", actor);
  await next();
});

export const requireAuth = createMiddleware(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });

  if (!session) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  await next();
});

export const requirePermission = (permission: Permission) =>
  createMiddleware(async (c, next) => {
    const actor = await sessionActor(c.req.raw.headers);

    if (!actor) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (!actor.permissions.has(permission)) {
      return c.json(
        { error: `Forbidden: missing ${permission}` },
        403,
      );
    }

    c.set("actor", actor);
    await next();
  });
