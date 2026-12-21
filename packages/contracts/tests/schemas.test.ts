import { describe, expect, test } from "bun:test";
import {
  DEFAULT_STUDENT_COUNT,
  ROLES,
  adminPostListQuerySchema,
  categoryUpdateSchema,
  createUserSchema,
  documentInputSchema,
  documentUpdateSchema,
  librarySchema,
  postCategoryInputSchema,
  postCategoryUpdateSchema,
  postInputSchema,
  postListQuerySchema,
  postReviewSchema,
  postStatusSchema,
  postUpdateSchema,
  publicPostSchema,
  publicPostSummarySchema,
  publicTeacherSchema,
  roleSchema,
  settingsInputSchema,
  siteStatsSchema,
  teacherInputSchema,
  teacherUpdateSchema,
  updateUserSchema,
} from "../src/index";

describe("contracts status constants", () => {
  test("post statuses stay in workflow order", () => {
    expect(postStatusSchema.options).toEqual([
      "draft",
      "pending",
      "revision",
      "published",
    ]);
    expect(postStatusSchema.safeParse("archived").success).toBe(false);
    expect(adminPostListQuerySchema.parse({ status: "pending" })).toEqual({
      status: "pending",
    });
  });

  test("roles and default student count are canonical", () => {
    expect([...roleSchema.options]).toEqual([...ROLES]);
    expect(DEFAULT_STUDENT_COUNT).toBe("1178");
  });
});

describe("contracts input schemas", () => {
  test("post create applies defaults and update keeps omitted fields absent", () => {
    expect(postInputSchema.parse({ title: "T", slug: "t", content: "Body" })).toEqual({
      title: "T",
      slug: "t",
      excerpt: "",
      content: "Body",
      contentHtml: null,
      category: "Hírek",
      image: null,
      gallery: [],
    });
    expect(postUpdateSchema.parse({})).toEqual({});
    expect(postUpdateSchema.parse({ title: "Only title" })).toEqual({
      title: "Only title",
    });
    expect(postListQuerySchema.parse({})).toEqual({ limit: 10, offset: 0 });
  });

  test("post review requires a note only for rejections", () => {
    expect(postReviewSchema.safeParse({ decision: "approve" }).success).toBe(true);
    expect(postReviewSchema.safeParse({ decision: "reject" }).success).toBe(false);
    const rejected = postReviewSchema.safeParse({ decision: "reject", note: "  " });
    expect(rejected.success).toBe(false);
    if (!rejected.success) {
      expect(rejected.error.issues[0]?.message).toBe("Rejection requires a note");
    }
    expect(postReviewSchema.safeParse({ decision: "reject", note: "Fix" }).success).toBe(
      true,
    );
  });

  test("teacher, document and category schemas keep defaults and partial updates", () => {
    expect(teacherInputSchema.parse({ name: "Tanár" })).toEqual({
      name: "Tanár",
      role: "",
      email: null,
      room: null,
      photo: null,
      sortOrder: 0,
      published: true,
    });
    expect(teacherUpdateSchema.parse({})).toEqual({});
    expect(teacherUpdateSchema.parse({ published: false })).toEqual({
      published: false,
    });

    expect(
      documentInputSchema.parse({
        categoryId: "cat",
        slug: "doc",
        title: "Doc",
      }),
    ).toEqual({
      categoryId: "cat",
      slug: "doc",
      title: "Doc",
      file: null,
      protected: false,
      sortOrder: 0,
    });
    expect(documentUpdateSchema.parse({})).toEqual({});
    expect(categoryUpdateSchema.parse({ id: "other", title: "Renamed" })).toEqual({
      title: "Renamed",
    });

    expect(
      postCategoryInputSchema.parse({ title: "News", slug: "news" }),
    ).toEqual({ title: "News", slug: "news", sortOrder: 0 });
    expect(postCategoryUpdateSchema.parse({})).toEqual({});
  });

  test("settings input trims and requires a student count", () => {
    expect(settingsInputSchema.parse({ students: " 1200 " })).toEqual({
      students: "1200",
    });
    const empty = settingsInputSchema.safeParse({ students: "   " });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues[0]?.message).toBe("Student count is required");
    }
  });

  test("user schemas enforce permission keys and defaults", () => {
    expect(
      createUserSchema.parse({
        name: "User",
        email: "user@example.com",
        password: "password1",
      }),
    ).toEqual({
      name: "User",
      email: "user@example.com",
      password: "password1",
      role: "inactive",
      permissions: [],
    });
    const unknown = createUserSchema.safeParse({
      name: "User",
      email: "user@example.com",
      password: "password1",
      permissions: ["not.a.permission"],
    });
    expect(unknown.success).toBe(false);
    expect(
      updateUserSchema.safeParse({ permissions: ["not.a.permission"] }).success,
    ).toBe(false);
  });
});

describe("contracts wire response schemas", () => {
  test("public schemas expose the expected fields", () => {
    const post = {
      id: "p",
      title: "Title",
      slug: "title",
      excerpt: "",
      content: "Body",
      contentHtml: null,
      category: "Hírek",
      image: null,
      gallery: [],
      publishedAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    expect(publicPostSchema.parse(post)).toEqual(post);
    expect(publicPostSummarySchema.parse(post)).not.toHaveProperty("content");

    const teacher = {
      id: "t",
      name: "Tanár",
      role: "",
      email: null,
      room: null,
      photo: null,
      sortOrder: 0,
      published: true,
    };
    expect(publicTeacherSchema.parse(teacher)).toEqual({
      id: "t",
      name: "Tanár",
      role: "",
      email: null,
      room: null,
      photo: null,
    });
    expect(
      librarySchema.parse({
        categories: [
          {
            id: "c",
            slug: "cat",
            title: "Cat",
            sortOrder: 0,
            docs: [
              {
                id: "d",
                categoryId: "c",
                slug: "doc",
                title: "Doc",
                file: null,
                protected: false,
                sortOrder: 0,
              },
            ],
          },
        ],
      }).categories[0]?.docs.length,
    ).toBe(1);
    expect(
      siteStatsSchema.parse({
        teachers: 1,
        students: "1178",
        classrooms: null,
        labs: 2,
      }).students,
    ).toBe("1178");
  });
});
