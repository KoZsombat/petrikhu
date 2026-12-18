import { z } from "zod";

export const teacherInputSchema = z.object({
  name: z.string().min(1).max(200),
  role: z.string().max(300).default(""),
  email: z.string().max(200).nullable().default(null),
  room: z.string().max(200).nullable().default(null),
  photo: z.string().max(1000).nullable().default(null),
  sortOrder: z.number().int().min(0).default(0),
  published: z.boolean().default(true),
});

/** Explicit optional fields so omitted fields keep their stored values (no create defaults). */
export const teacherUpdateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  role: z.string().max(300).optional(),
  email: z.string().max(200).nullable().optional(),
  room: z.string().max(200).nullable().optional(),
  photo: z.string().max(1000).nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
  published: z.boolean().optional(),
});

export type TeacherInput = z.infer<typeof teacherInputSchema>;
export type TeacherUpdate = z.infer<typeof teacherUpdateSchema>;
