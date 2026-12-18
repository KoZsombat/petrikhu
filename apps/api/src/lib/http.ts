import type { Context } from "hono";

export const deleteOr404 = async (
  c: Context,
  run: () => Promise<{ id: string }[]>,
  message: string,
) => {
  const deleted = await run();
  if (deleted.length === 0) {
    return c.json({ error: message }, 404);
  }
  return c.body(null, 204);
};
