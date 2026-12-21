import { describe, expect, test } from "bun:test";
import {
  documentUpdateSchema,
  postInputSchema,
  postUpdateSchema,
  teacherUpdateSchema,
} from "../src/lib/schemas";

const basePost = {
  title: "Title",
  slug: "title",
  excerpt: "",
  content: "Body",
  category: "Hírek",
  image: null,
};

describe("admin update schemas", () => {
  test("partial post update does not inject gallery default", () => {
    expect(postUpdateSchema.parse({ title: "Only title" })).toEqual({ title: "Only title" });
    expect(postUpdateSchema.parse({})).toEqual({});
  });

  test("partial teacher update keeps omitted fields absent", () => {
    expect(teacherUpdateSchema.parse({ published: false })).toEqual({ published: false });
    expect(teacherUpdateSchema.parse({})).toEqual({});
  });

  test("partial document update keeps omitted fields absent", () => {
    expect(documentUpdateSchema.parse({ title: "Doc" })).toEqual({ title: "Doc" });
    expect(documentUpdateSchema.parse({})).toEqual({});
  });

  test("post input injects empty gallery and contentHtml defaults and trims provided images", () => {
    expect(postInputSchema.parse(basePost)).toEqual({ ...basePost, contentHtml: null, gallery: [] });
    expect(postInputSchema.parse({ ...basePost, gallery: [" /api/media/a "] }).gallery).toEqual(["/api/media/a"]);
  });

  test("post input rejects more than 24 gallery images", () => {
    const gallery = Array.from({ length: 25 }, (_, index) => `/api/media/${index}`);
    expect(postInputSchema.safeParse({ ...basePost, gallery }).success).toBe(false);
  });

  test("post update validates provided gallery without injecting a default", () => {
    expect(postUpdateSchema.parse({ gallery: ["/api/media/a"] })).toEqual({ gallery: ["/api/media/a"] });
    expect(postUpdateSchema.parse({})).toEqual({});
    expect(
      postUpdateSchema.safeParse({ gallery: ["x".repeat(501)] }).success,
    ).toBe(false);
  });
});
