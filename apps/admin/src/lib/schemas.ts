import {
  adminUserSchema,
  categoryInputSchema,
  createUserSchema,
  documentCategorySchema,
  documentInputSchema,
  documentSchema,
  documentUpdateSchema,
  mediaSchema,
  myPermissionsSchema,
  permissionCatalogSchema,
  permissionInfoSchema,
  postActionsSchema,
  postCategoryInputSchema,
  postCategorySchema as sharedPostCategorySchema,
  postHistoryEntrySchema,
  postInputSchema,
  postStatusSchema,
  postSummarySchema,
  postUpdateSchema,
  roleSchema,
  ROLES,
  settingsInputSchema as siteSettingsInputSchema,
  siteSettingsSchema,
  teacherInputSchema,
  teacherSchema,
  teacherUpdateSchema,
  updateUserSchema,
} from "@petrikhu/contracts";
import { z } from "zod";

export {
  categoryInputSchema,
  createUserSchema,
  documentCategorySchema,
  documentInputSchema,
  documentSchema,
  documentUpdateSchema,
  mediaSchema,
  myPermissionsSchema,
  permissionCatalogSchema,
  permissionInfoSchema,
  postActionsSchema,
  postCategoryInputSchema,
  postHistoryEntrySchema,
  postInputSchema,
  postStatusSchema,
  postUpdateSchema,
  roleSchema,
  siteSettingsInputSchema,
  siteSettingsSchema,
  teacherInputSchema,
  teacherSchema,
  teacherUpdateSchema,
};

export const ROLE_VALUES = ROLES;
export type Role = z.infer<typeof roleSchema>;
export type PermissionCatalog = z.infer<typeof permissionCatalogSchema>;
export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export type SiteSettingsInput = z.infer<typeof siteSettingsInputSchema>;
export type MediaItem = z.infer<typeof mediaSchema>;
export type UpdateUserInput = Omit<z.input<typeof updateUserSchema>, "permissions"> & {
  permissions?: string[];
};

export const postSchema = postSummarySchema.extend({
  content: z.string().optional(),
  contentHtml: z.string().nullable().optional(),
  reviewerName: z.string().nullable().optional(),
  history: z.array(postHistoryEntrySchema).default([]),
});

export const postsSchema = z.array(postSchema);

export const postCategorySchema = sharedPostCategorySchema;
export const postCategoriesSchema = z.array(postCategorySchema);

export const teachersSchema = z.array(teacherSchema);
export const categorySchema = documentCategorySchema;
export const categoriesSchema = z.array(categorySchema);
export const mediaListSchema = z.array(mediaSchema);

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  editor: "Szerkesztő",
  reviewer: "Jóváhagyó",
  author: "Szerző",
  inactive: "Inaktív",
};

export const userSchema = adminUserSchema;
export const usersSchema = z.array(adminUserSchema);

export const loginSchema = z.object({
  email: z.email("Érvényes e-mail címet adj meg"),
  password: z.string().min(8, "A jelszó legalább 8 karakter legyen."),
});

export type Post = z.infer<typeof postSchema>;
export type PostCategory = z.infer<typeof sharedPostCategorySchema>;
export type PostCategoryInput = z.infer<typeof postCategoryInputSchema>;
export type PostInput = z.infer<typeof postInputSchema>;
export type Teacher = z.infer<typeof teacherSchema>;
export type TeacherInput = z.infer<typeof teacherInputSchema>;
export type Document = z.infer<typeof documentSchema>;
export type DocumentInput = z.infer<typeof documentInputSchema>;
export type Category = z.infer<typeof categorySchema>;
export type AdminUser = z.infer<typeof adminUserSchema>;
export type CreateUserInput = Omit<
  z.input<typeof createUserSchema>,
  "role" | "permissions"
> & {
  role: Role;
  permissions: string[];
};

export const STATUS_LABEL: Record<Post["status"], string> = {
  draft: "Piszkozat",
  pending: "Jóváhagyásra vár",
  revision: "Javításra visszaküldve",
  published: "Publikált",
};

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
