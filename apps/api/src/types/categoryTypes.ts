import { z } from "zod";

const categorySlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const postCategoryInputSchema = z.object({
  title: z.string().trim().min(1).max(100),
  slug: categorySlugSchema,
  sortOrder: z.number().int().min(0).default(0),
});

export const postCategoryUpdateSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  sortOrder: z.number().int().min(0).optional(),
});
