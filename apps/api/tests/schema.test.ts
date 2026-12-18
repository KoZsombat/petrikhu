import { describe, expect, test } from "bun:test";
import { getTableConfig } from "drizzle-orm/pg-core";
import {
  documentCategories,
  documents,
  postCategories,
  posts,
  teachers,
} from "../src/db/schema";

describe("shared timestamp columns", () => {
  test("timestamp tables expose createdAt and updatedAt defaults", () => {
    for (const table of [posts, teachers, postCategories, documentCategories, documents]) {
      const { columns } = getTableConfig(table);
      const createdAt = columns.find((column) => column.name === "createdAt");
      const updatedAt = columns.find((column) => column.name === "updatedAt");

      expect(createdAt?.notNull).toBe(true);
      expect(createdAt?.hasDefault).toBe(true);
      expect(updatedAt?.notNull).toBe(true);
      expect(updatedAt?.hasDefault).toBe(true);
      expect(updatedAt?.onUpdateFn).toBeTruthy();
    }
  });
});
