import { z } from "zod";
import { postStatusSchema } from "./postTypes";
import { roleSchema } from "./userTypes";

export const postActionsSchema = z.object({
  edit: z.boolean(),
  submit: z.boolean(),
  review: z.boolean(),
  delete: z.boolean(),
});

export const postHistoryEntrySchema = z.object({
  id: z.string(),
  action: z.string(),
  fromStatus: z.string().nullable(),
  toStatus: z.string().nullable(),
  note: z.string().nullable(),
  actorName: z.string().nullable(),
  createdAt: z.string(),
});

export const postSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  excerpt: z.string(),
  category: z.string(),
  image: z.string().nullable(),
  gallery: z.array(z.string()),
  published: z.boolean(),
  status: postStatusSchema,
  reviewNote: z.string().nullable(),
  authorId: z.string(),
  authorName: z.string().nullable(),
  submittedAt: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  publishedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  actions: postActionsSchema,
});

export const postSchema = postSummarySchema.extend({
  content: z.string(),
  contentHtml: z.string().nullable(),
  reviewerName: z.string().nullable(),
  history: z.array(postHistoryEntrySchema),
});

export const publicPostSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  excerpt: z.string(),
  content: z.string(),
  contentHtml: z.string().nullable(),
  category: z.string(),
  image: z.string().nullable(),
  gallery: z.array(z.string()),
  publishedAt: z.string(),
  updatedAt: z.string(),
});

export const publicPostSummarySchema = publicPostSchema.omit({
  content: true,
  contentHtml: true,
});

export const postListSchema = z.object({
  posts: z.array(publicPostSummarySchema),
  total: z.number().int(),
});

export const teacherSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  email: z.string().nullable(),
  room: z.string().nullable(),
  photo: z.string().nullable(),
  sortOrder: z.number().int(),
  published: z.boolean(),
});

export const publicTeacherSchema = teacherSchema.omit({
  sortOrder: true,
  published: true,
});

export const documentSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  slug: z.string(),
  title: z.string(),
  file: z.string().nullable(),
  protected: z.boolean(),
  sortOrder: z.number().int(),
});

export const documentCategorySchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  sortOrder: z.number().int(),
  docs: z.array(documentSchema),
});

export const librarySchema = z.object({
  categories: z.array(documentCategorySchema),
});

export const postCategorySchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  sortOrder: z.number().int(),
});

export const mediaSchema = z.object({
  id: z.string(),
  name: z.string(),
  mime: z.string(),
  size: z.number(),
  url: z.string(),
  createdAt: z.string(),
});

export const adminUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  permissions: z.array(z.string()),
  isSeededAdmin: z.boolean(),
  createdAt: z.string(),
});

export const permissionInfoSchema = z.object({
  key: z.string(),
  label: z.string(),
  group: z.string(),
});

export const permissionCatalogSchema = z.object({
  permissions: z.array(permissionInfoSchema),
});

export const myPermissionsSchema = z.object({
  permissions: z.array(z.string()),
});

export const siteStatsSchema = z.object({
  teachers: z.number().int(),
  documents: z.number().int(),
  posts: z.number().int(),
  students: z.string(),
  classrooms: z.number().int().nullable(),
  labs: z.number().int().nullable(),
});

export const siteSettingsSchema = z.object({ students: z.string() });

export type PostActions = z.infer<typeof postActionsSchema>;
export type PostHistoryEntry = z.infer<typeof postHistoryEntrySchema>;
export type PostSummary = z.infer<typeof postSummarySchema>;
export type Post = z.infer<typeof postSchema>;
export type PublicPost = z.infer<typeof publicPostSchema>;
export type PublicPostSummary = z.infer<typeof publicPostSummarySchema>;
export type PostList = z.infer<typeof postListSchema>;
export type Teacher = z.infer<typeof teacherSchema>;
export type PublicTeacher = z.infer<typeof publicTeacherSchema>;
export type Document = z.infer<typeof documentSchema>;
export type DocumentCategory = z.infer<typeof documentCategorySchema>;
export type Library = z.infer<typeof librarySchema>;
export type PostCategory = z.infer<typeof postCategorySchema>;
export type MediaItem = z.infer<typeof mediaSchema>;
export type AdminUser = z.infer<typeof adminUserSchema>;
export type PermissionInfo = z.infer<typeof permissionInfoSchema>;
export type PermissionCatalog = z.infer<typeof permissionCatalogSchema>;
export type MyPermissions = z.infer<typeof myPermissionsSchema>;
export type SiteStats = z.infer<typeof siteStatsSchema>;
export type SiteSettings = z.infer<typeof siteSettingsSchema>;
