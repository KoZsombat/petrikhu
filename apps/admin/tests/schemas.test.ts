import { describe, expect, test } from "bun:test";
import {
  documentUpdateSchema,
  postUpdateSchema,
  teacherUpdateSchema,
} from "../src/lib/schemas";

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
});
