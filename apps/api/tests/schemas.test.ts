import { describe, expect, test } from "bun:test";
import {
  categoryUpdateSchema,
  documentUpdateSchema,
} from "../src/types/docTypes";
import { postInputSchema, postUpdateSchema } from "../src/types/postTypes";
import { teacherInputSchema, teacherUpdateSchema } from "../src/types/teacherTypes";

describe("update schemas do not inject create defaults", () => {
  test("partial post update keeps omitted fields absent", () => {
    expect(postUpdateSchema.parse({ title: "Only title" })).toEqual({ title: "Only title" });
    expect(postUpdateSchema.parse({})).toEqual({});
  });

  test("partial teacher update keeps omitted fields absent", () => {
    expect(teacherUpdateSchema.parse({ published: false })).toEqual({ published: false });
    expect(teacherUpdateSchema.parse({})).toEqual({});
  });

  test("partial document and category updates keep omitted fields absent", () => {
    expect(documentUpdateSchema.parse({ title: "Doc" })).toEqual({ title: "Doc" });
    expect(documentUpdateSchema.parse({})).toEqual({});
    expect(categoryUpdateSchema.parse({ title: "Category" })).toEqual({ title: "Category" });
    expect(categoryUpdateSchema.parse({})).toEqual({});
  });

  test("category update cannot change id", () => {
    const parsed = categoryUpdateSchema.parse({ id: "other", title: "Renamed" });
    expect(parsed).toEqual({ title: "Renamed" });
  });

  test("create schemas still apply their defaults", () => {
    const post = postInputSchema.parse({ title: "T", slug: "t", content: "Body" });
    expect(post.category).toBe("Hírek");
    expect(post.gallery).toEqual([]);
    expect(post.contentHtml).toBeNull();

    const teacher = teacherInputSchema.parse({ name: "Tanár" });
    expect(teacher.published).toBe(true);
    expect(teacher.sortOrder).toBe(0);
  });
});
