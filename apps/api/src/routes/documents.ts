import { and, asc, eq, ne } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../db";
import { documentCategories, documents } from "../db/schema";
import { deleteOr404 } from "../lib/http";
import { relativizeMedia } from "../lib/media-url";
import { requirePermission } from "../middleware/auth";
import {
  categoryInputSchema,
  categoryUpdateSchema,
  documentInputSchema,
  documentUpdateSchema,
} from "@petrikhu/contracts";
import { validateJson } from "../validation";

const toDocument = (
  document: typeof documents.$inferSelect,
  includeProtectedFile = false,
) => ({
  id: document.id,
  categoryId: document.categoryId,
  slug: document.slug,
  title: document.title,
  file:
    document.protected && !includeProtectedFile
      ? null
      : relativizeMedia(document.file),
  protected: document.protected,
  sortOrder: document.sortOrder,
});

const toCategory = (
  category: typeof documentCategories.$inferSelect,
  docs: ReturnType<typeof toDocument>[],
) => ({
  id: category.id,
  slug: category.slug,
  title: category.title,
  sortOrder: category.sortOrder,
  docs,
});

const documentCategoryExists = async (categoryId: string) => {
  const row = await db.query.documentCategories.findFirst({
    where: eq(documentCategories.id, categoryId),
    columns: { id: true },
  });
  return Boolean(row);
};

const loadLibrary = async (includeProtectedFile: boolean) => {
  const [categories, rows] = await Promise.all([
    db
      .select()
      .from(documentCategories)
      .orderBy(asc(documentCategories.sortOrder), asc(documentCategories.title)),
    includeProtectedFile
      ? db.select().from(documents)
      : db
          .select()
          .from(documents)
          .orderBy(asc(documents.sortOrder), asc(documents.title)),
  ]);

  return categories.map((category) =>
    toCategory(
      category,
      rows
        .filter((document) => document.categoryId === category.id)
        .map((document) => toDocument(document, includeProtectedFile)),
    ),
  );
};

export const registerDocumentRoutes = (app: Hono) => {
  app.get("/api/documents", async (c) =>
    c.json({ categories: await loadLibrary(false) }),
  );

  app.get(
    "/api/admin/documents",
    requirePermission("documents.view"),
    async (c) => {
      const rows = await db
        .select()
        .from(documents)
        .orderBy(asc(documents.categoryId), asc(documents.sortOrder));

      return c.json(rows.map((row) => toDocument(row, true)));
    },
  );

  app.post(
    "/api/admin/documents",
    requirePermission("documents.manage"),
    validateJson(documentInputSchema),
    async (c) => {
      const input = c.req.valid("json");

      if (input.protected && input.file) {
        return c.json(
          { error: "A protected document cannot have a file; clear the file" },
          400,
        );
      }

      if (!(await documentCategoryExists(input.categoryId))) {
        return c.json({ error: "Category not found" }, 400);
      }

      const conflict = await db.query.documents.findFirst({
        where: (table, { and, eq }) =>
          and(eq(table.categoryId, input.categoryId), eq(table.slug, input.slug)),
      });

      if (conflict) {
        return c.json({ error: "Slug already exists in the category" }, 409);
      }

      const [created] = await db.insert(documents).values(input).returning();
      return c.json(toDocument(created, true), 201);
    },
  );

  app.put(
    "/api/admin/documents/:id",
    requirePermission("documents.manage"),
    validateJson(documentUpdateSchema),
    async (c) => {
      const id = c.req.param("id");
      const input = c.req.valid("json");

      if (Object.keys(input).length === 0) {
        return c.json({ error: "No changes supplied" }, 400);
      }

      const existing = await db.query.documents.findFirst({
        where: eq(documents.id, id),
      });

      if (!existing) return c.json({ error: "Document not found" }, 404);

      const nextProtected = input.protected ?? existing.protected;
      const nextFile = input.file !== undefined ? input.file : existing.file;
      if (nextProtected && nextFile) {
        return c.json(
          { error: "A protected document cannot have a file; clear the file" },
          400,
        );
      }

      const categoryId = input.categoryId ?? existing.categoryId;
      const slug = input.slug ?? existing.slug;

      if (
        categoryId !== existing.categoryId &&
        !(await documentCategoryExists(categoryId))
      ) {
        return c.json({ error: "Category not found" }, 400);
      }

      if (categoryId !== existing.categoryId || slug !== existing.slug) {
        const conflict = await db.query.documents.findFirst({
          where: (table, { and, eq }) =>
            and(eq(table.categoryId, categoryId), eq(table.slug, slug)),
        });

        if (conflict) {
          return c.json({ error: "Slug already exists in the category" }, 409);
        }
      }

      const [updated] = await db
        .update(documents)
        .set(input)
        .where(eq(documents.id, id))
        .returning();

      return c.json(toDocument(updated, true));
    },
  );

  app.delete(
    "/api/admin/documents/:id",
    requirePermission("documents.manage"),
    async (c) => {
      const id = c.req.param("id");
      return deleteOr404(
        c,
        () => db.delete(documents).where(eq(documents.id, id)).returning({ id: documents.id }),
        "Document not found",
      );
    },
  );

  app.get(
    "/api/admin/document-categories",
    requirePermission("documents.view"),
    async (c) => c.json(await loadLibrary(true)),
  );

  app.post(
    "/api/admin/document-categories",
    requirePermission("documents.manage"),
    validateJson(categoryInputSchema),
    async (c) => {
      const input = c.req.valid("json");
      const id = input.id ?? input.slug;

      const conflict = await db.query.documentCategories.findFirst({
        where: (table, { or, eq }) =>
          or(eq(table.id, id), eq(table.slug, input.slug)),
      });

      if (conflict) {
        return c.json({ error: "Category slug already exists" }, 409);
      }

      const [created] = await db
        .insert(documentCategories)
        .values({
          id,
          slug: input.slug,
          title: input.title,
          sortOrder: input.sortOrder,
        })
        .returning();

      return c.json(toCategory(created, []), 201);
    },
  );

  app.put(
    "/api/admin/document-categories/:id",
    requirePermission("documents.manage"),
    validateJson(categoryUpdateSchema),
    async (c) => {
      const id = c.req.param("id");
      const input = c.req.valid("json");

      if (Object.keys(input).length === 0) {
        return c.json({ error: "No changes supplied" }, 400);
      }

      const existing = await db.query.documentCategories.findFirst({
        where: eq(documentCategories.id, id),
      });

      if (!existing) return c.json({ error: "Category not found" }, 404);

      if (input.slug !== undefined && input.slug !== existing.slug) {
        const conflict = await db.query.documentCategories.findFirst({
          where: and(
            eq(documentCategories.slug, input.slug),
            ne(documentCategories.id, id),
          ),
        });
        if (conflict) {
          return c.json({ error: "Category slug already exists" }, 409);
        }
      }

      const [updated] = await db
        .update(documentCategories)
        .set(input)
        .where(eq(documentCategories.id, id))
        .returning();

      if (!updated) return c.json({ error: "Category not found" }, 404);

      const rows = await db
        .select()
        .from(documents)
        .where(eq(documents.categoryId, id));

      return c.json(toCategory(updated, rows.map((row) => toDocument(row, true))));
    },
  );

  app.delete(
    "/api/admin/document-categories/:id",
    requirePermission("documents.manage"),
    async (c) => {
      const id = c.req.param("id");
      return deleteOr404(
        c,
        () =>
          db
            .delete(documentCategories)
            .where(eq(documentCategories.id, id))
            .returning({ id: documentCategories.id }),
        "Category not found",
      );
    },
  );
};
