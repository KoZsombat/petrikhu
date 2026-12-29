import { and, count, desc, eq, ilike, like, notLike, or, sql } from "drizzle-orm";
import type { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { db } from "../db";
import { documents, media, posts, teachers } from "../db/schema";
import { deleteOr404 } from "../lib/http";
import { referencesMedia } from "../lib/media-references";
import {
  contentDisposition,
  isAllowedMediaType,
  isInlineMediaType,
  MAX_MEDIA_BYTES,
  MEDIA_BODY_OVERHEAD_BYTES,
} from "../lib/media-policy";
import { mediaPath } from "../lib/media-url";
import { containsLikePattern, escapeLikePattern } from "../lib/search";
import { contentMatchesMime } from "../lib/sniff";
import { requirePermission } from "../middleware/auth";

const toMediaItem = (row: {
  id: string;
  name: string;
  mime: string;
  size: number;
  createdAt: Date;
}) => ({
  id: row.id,
  name: row.name,
  mime: row.mime,
  size: row.size,
  url: mediaPath(row.id),
  createdAt: row.createdAt.toISOString(),
});

const parseCount = (value: string | undefined, fallback: number, minimum: number, maximum: number): number => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < minimum) return fallback;
  return Math.min(maximum, parsed);
};

export const registerMediaRoutes = (app: Hono) => {
  app.get("/api/media/:id", async (c) => {
    const id = c.req.param("id");
    const row = await db.query.media.findFirst({ where: eq(media.id, id) });

    if (!row) {
      return c.json({ error: "Image not found" }, 404);
    }

    const etag = `"${row.id}"`;
    const headers: Record<string, string> = {
      "content-type": row.mime,
      "content-length": String(row.size),
      "cache-control": "public, max-age=31536000, immutable",
      "content-disposition": contentDisposition(row.name, row.mime),
      "x-content-type-options": "nosniff",
      etag,
    };
    if (!isInlineMediaType(row.mime)) {
      headers["content-security-policy"] = "sandbox; default-src 'none'";
    }

    if (c.req.header("if-none-match") === etag) {
      return new Response(null, { status: 304, headers });
    }

    return new Response(row.data, { headers });
  });

  app.get(
    "/api/admin/media",
    requirePermission("media.view"),
    async (c) => {
      const kind = c.req.query("kind") === "document" ? "document" : "image";
      const limit = parseCount(c.req.query("limit"), 60, 1, 120);
      const offset = parseCount(c.req.query("offset"), 0, 0, 100_000);
      const q = c.req.query("q")?.trim();

      const filters = and(
        kind === "document"
          ? notLike(media.mime, "image/%")
          : like(media.mime, "image/%"),
        q ? ilike(media.name, containsLikePattern(q)) : undefined,
      );

      const [rows, totalRows] = await Promise.all([
        db
        .select({
          id: media.id,
          name: media.name,
          mime: media.mime,
          size: media.size,
          createdAt: media.createdAt,
        })
          .from(media)
          .where(filters)
          .orderBy(desc(media.createdAt), desc(media.id))
          .limit(limit)
          .offset(offset),
        db.select({ total: count() }).from(media).where(filters),
      ]);

      c.header("x-total-count", String(totalRows[0]?.total ?? 0));

      return c.json(rows.map(toMediaItem));
    },
  );

  app.post(
    "/api/admin/media",
    requirePermission("media.upload"),
    bodyLimit({
      maxSize: MAX_MEDIA_BYTES + MEDIA_BODY_OVERHEAD_BYTES,
      onError: (c) => c.json({ error: "File is larger than 25 MB" }, 413),
    }),
    async (c) => {
      const body = await c.req.parseBody();
      const file = body.file;

      if (!(file instanceof File)) {
        return c.json({ error: "Missing file" }, 400);
      }

      if (!isAllowedMediaType(file.type)) {
        return c.json(
          { error: "Only images and common document types are allowed" },
          415,
        );
      }

      if (file.size > MAX_MEDIA_BYTES) {
        return c.json({ error: "File is larger than 25 MB" }, 413);
      }

      const data = Buffer.from(await file.arrayBuffer());

      if (!contentMatchesMime(file.type, data)) {
        return c.json(
          { error: "File content does not match its declared type" },
          415,
        );
      }

      const [created] = await db
        .insert(media)
        .values({
          name: file.name || "image",
          mime: file.type,
          size: file.size,
          data,
        })
        .returning();

      return c.json(toMediaItem(created), 201);
    },
  );

  app.delete(
    "/api/admin/media/:id",
    requirePermission("media.delete"),
    async (c) => {
      const id = c.req.param("id");
      const existing = await db.query.media.findFirst({
        where: eq(media.id, id),
        columns: { id: true },
      });

      if (!existing) {
        return c.json({ error: "Image not found" }, 404);
      }

      const pattern = `%${escapeLikePattern(id)}%`;
      const [postRows, documentRows, teacherRows] = await Promise.all([
        db
          .select({
            image: posts.image,
            gallery: posts.gallery,
            contentHtml: posts.contentHtml,
          })
          .from(posts)
          .where(
            or(
              ilike(posts.image, pattern),
              ilike(posts.contentHtml, pattern),
              sql`${posts.gallery}::text ilike ${pattern}`,
            ),
          ),
        db
          .select({ file: documents.file })
          .from(documents)
          .where(ilike(documents.file, pattern)),
        db
          .select({ photo: teachers.photo })
          .from(teachers)
          .where(ilike(teachers.photo, pattern)),
      ]);

      const referenced =
        postRows.some(
          (row) =>
            referencesMedia(row.image, id) ||
            row.gallery.some((url) => referencesMedia(url, id)) ||
            referencesMedia(row.contentHtml, id),
        ) ||
        documentRows.some((row) => referencesMedia(row.file, id)) ||
        teacherRows.some((row) => referencesMedia(row.photo, id));

      if (referenced) {
        return c.json(
          {
            error:
              "Media is still referenced by a post, document or teacher; remove those references first",
          },
          409,
        );
      }

      return deleteOr404(
        c,
        () => db.delete(media).where(eq(media.id, id)).returning({ id: media.id }),
        "Image not found",
      );
    },
  );
};
