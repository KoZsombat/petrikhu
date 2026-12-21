import {
  categoriesSchema,
  categorySchema,
  createUserSchema,
  documentInputSchema,
  documentSchema,
  documentUpdateSchema,
  postCategoriesSchema,
  postCategoryInputSchema,
  postCategorySchema,
  postInputSchema,
  postUpdateSchema,
  mediaListSchema,
  mediaSchema,
  myPermissionsSchema,
  permissionCatalogSchema,
  postsSchema,
  postSchema,
  siteSettingsInputSchema,
  siteSettingsSchema,
  teacherInputSchema,
  teacherSchema,
  teachersSchema,
  teacherUpdateSchema,
  userSchema,
  usersSchema,
  type AdminUser,
  type Category,
  type CreateUserInput,
  type MediaItem,
  type Document,
  type DocumentInput,
  type Post,
  type PostCategory,
  type PostCategoryInput,
  type PostInput,
  type PermissionCatalog,
  type SiteSettings,
  type SiteSettingsInput,
  type UpdateUserInput,
  type Teacher,
  type TeacherInput,
} from "./schemas";
import { API_URL } from "./auth-client";
import { z } from "zod";

const publicCountsSchema = z.object({
  posts: z.number(),
  teachers: z.number(),
  documents: z.number(),
});

export async function publicCounts(): Promise<z.infer<typeof publicCountsSchema>> {
  const [postList, teacherList, library] = await Promise.all([
    api(z.object({ total: z.number() }), "/api/posts?limit=1"),
    api(z.array(z.object({ id: z.string() })), "/api/teachers"),
    api(
      z.object({
        categories: z.array(z.object({ docs: z.array(z.object({ id: z.string() })) })),
      }),
      "/api/documents",
    ),
  ]);

  return publicCountsSchema.parse({
    posts: postList.total,
    teachers: teacherList.length,
    documents: library.categories.reduce((sum, c) => sum + c.docs.length, 0),
  });
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const errorMessage = (cause: unknown, fallback: string) =>
  cause instanceof Error ? cause.message : fallback;

async function apiFetch(path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData)
        ? { "content-type": "application/json" }
        : {}),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    let message = res.statusText || "Request failed";

    try {
      const body: unknown = await res.json();
      if (
        body &&
        typeof body === "object" &&
        "error" in body &&
        typeof body.error === "string"
      ) {
        message = body.error;
      }
    } catch {
    }

    throw new ApiError(res.status, message);
  }

  if (res.status === 204) {
    return null;
  }

  return res.json();
}

async function api<S extends z.ZodType>(
  schema: S,
  path: string,
  init?: RequestInit,
): Promise<z.output<S>> {
  return schema.parse(await apiFetch(path, init));
}

const json = (body: unknown) => JSON.stringify(body);

export async function listPosts(): Promise<Post[]> {
  return api(postsSchema, "/api/admin/posts");
}

export async function getAdminPost(id: string): Promise<Post> {
  return api(postSchema, `/api/admin/posts/${id}`);
}

export async function createPost(input: PostInput): Promise<Post> {
  return api(postSchema, "/api/admin/posts", {
    method: "POST",
    body: json(postInputSchema.parse(input)),
  });
}

export async function updatePost(
  id: string,
  input: Partial<PostInput>,
): Promise<Post> {
  return api(postSchema, `/api/admin/posts/${id}`, {
    method: "PUT",
    body: json(postUpdateSchema.parse(input)),
  });
}

export async function deletePost(id: string): Promise<void> {
  await apiFetch(`/api/admin/posts/${id}`, { method: "DELETE" });
}

export async function submitPost(id: string): Promise<Post> {
  return api(postSchema, `/api/admin/posts/${id}/submit`, { method: "POST" });
}

export async function reviewPost(
  id: string,
  decision: "approve" | "reject",
  note?: string,
): Promise<Post> {
  return api(postSchema, `/api/admin/posts/${id}/review`, {
    method: "POST",
    body: json({ decision, note }),
  });
}

export async function listMedia(
  kind: "image" | "document" = "image",
  offset = 0,
  limit = 60,
  q = "",
): Promise<MediaItem[]> {
  const params = new URLSearchParams({
    kind,
    offset: String(offset),
    limit: String(limit),
  });
  if (q.trim()) params.set("q", q.trim());

  return api(mediaListSchema, `/api/admin/media?${params}`);
}

export async function uploadMedia(file: File): Promise<MediaItem> {
  const form = new FormData();
  form.append("file", file);
  return api(mediaSchema, "/api/admin/media", { method: "POST", body: form });
}

export async function deleteMedia(id: string): Promise<void> {
  await apiFetch(`/api/admin/media/${id}`, { method: "DELETE" });
}

export async function listTeachers(): Promise<Teacher[]> {
  return api(teachersSchema, "/api/admin/teachers");
}

export async function createTeacher(input: TeacherInput): Promise<Teacher> {
  return api(teacherSchema, "/api/admin/teachers", {
    method: "POST",
    body: json(teacherInputSchema.parse(input)),
  });
}

export async function updateTeacher(
  id: string,
  input: Partial<TeacherInput>,
): Promise<Teacher> {
  return api(teacherSchema, `/api/admin/teachers/${id}`, {
    method: "PUT",
    body: json(teacherUpdateSchema.parse(input)),
  });
}

export async function deleteTeacher(id: string): Promise<void> {
  await apiFetch(`/api/admin/teachers/${id}`, { method: "DELETE" });
}

export async function listCategories(): Promise<Category[]> {
  return api(categoriesSchema, "/api/admin/document-categories");
}

export async function createDocument(input: DocumentInput): Promise<Document> {
  return api(documentSchema, "/api/admin/documents", {
    method: "POST",
    body: json(documentInputSchema.parse(input)),
  });
}

export async function updateDocument(
  id: string,
  input: Partial<DocumentInput>,
): Promise<Document> {
  return api(documentSchema, `/api/admin/documents/${id}`, {
    method: "PUT",
    body: json(documentUpdateSchema.parse(input)),
  });
}

export async function deleteDocument(id: string): Promise<void> {
  await apiFetch(`/api/admin/documents/${id}`, { method: "DELETE" });
}

export async function createCategory(input: {
  slug: string;
  title: string;
  sortOrder: number;
}): Promise<Category> {
  return api(categorySchema, "/api/admin/document-categories", {
    method: "POST",
    body: json(input),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await apiFetch(`/api/admin/document-categories/${id}`, { method: "DELETE" });
}

export async function listPostCategories(): Promise<PostCategory[]> {
  return api(postCategoriesSchema, "/api/post-categories");
}

export async function createPostCategory(input: PostCategoryInput): Promise<PostCategory> {
  return api(postCategorySchema, "/api/admin/post-categories", {
    method: "POST",
    body: json(postCategoryInputSchema.parse(input)),
  });
}

export async function listUsers(): Promise<AdminUser[]> {
  return api(usersSchema, "/api/admin/users");
}

export async function createUser(input: CreateUserInput): Promise<AdminUser> {
  return api(userSchema, "/api/admin/users", {
    method: "POST",
    body: json(createUserSchema.parse(input)),
  });
}

export async function getMyPermissions(): Promise<{
  permissions: string[];
}> {
  return api(myPermissionsSchema, "/api/me/permissions");
}

export async function getPermissionCatalog(): Promise<PermissionCatalog> {
  return api(permissionCatalogSchema, "/api/admin/permissions");
}

export async function getSiteSettings(): Promise<SiteSettings> {
  return api(siteSettingsSchema, "/api/admin/settings");
}

export async function updateSiteSettings(
  input: SiteSettingsInput,
): Promise<SiteSettings> {
  return api(siteSettingsSchema, "/api/admin/settings", {
    method: "PUT",
    body: json(siteSettingsInputSchema.parse(input)),
  });
}

export async function updateUser(
  id: string,
  input: UpdateUserInput,
): Promise<AdminUser> {
  return api(userSchema, `/api/admin/users/${id}`, {
    method: "PUT",
    body: json(input),
  });
}

export async function deleteUser(id: string): Promise<void> {
  await apiFetch(`/api/admin/users/${id}`, { method: "DELETE" });
}
