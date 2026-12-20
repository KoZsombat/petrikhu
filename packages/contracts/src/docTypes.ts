import { z } from "zod";
import { mediaReferenceSchema } from "./urlTypes";

const slugSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const documentInputSchema = z.object({
  categoryId: z.string().min(1),
  slug: slugSchema,
  title: z.string().min(1).max(300),
  file: mediaReferenceSchema(1000).nullable().default(null),
  protected: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
});

export const documentUpdateSchema = z.object({
  categoryId: z.string().min(1).optional(),
  slug: slugSchema.optional(),
  title: z.string().min(1).max(300).optional(),
  file: mediaReferenceSchema(1000).nullable().optional(),
  protected: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const categoryInputSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  slug: slugSchema,
  title: z.string().min(1).max(300),
  sortOrder: z.number().int().min(0).default(0),
});

export const categoryUpdateSchema = z.object({
  slug: slugSchema.optional(),
  title: z.string().min(1).max(300).optional(),
  sortOrder: z.number().int().min(0).optional(),
});
