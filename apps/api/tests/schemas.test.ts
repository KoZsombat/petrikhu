import { describe, expect, test } from "bun:test";
import {
  categoryUpdateSchema,
  documentUpdateSchema,
} from "../src/types/docTypes";
import { postInputSchema, postUpdateSchema } from "../src/types/postTypes";
import { teacherInputSchema, teacherUpdateSchema } from "../src/types/teacherTypes";

describe("update schemas do not inject create defaults", () => {
  test.each([
    ["post", postUpdateSchema, { title: "Only title" }],
    ["teacher", teacherUpdateSchema, { published: false }],
    ["document", documentUpdateSchema, { title: "Doc" }],
    ["category", categoryUpdateSchema, { title: "Category" }],
  ])("partial %s update keeps omitted fields absent", (_name, schema, sample) => {
    expect(schema.parse(sample)).toEqual(sample);
    expect(schema.parse({})).toEqual({});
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
