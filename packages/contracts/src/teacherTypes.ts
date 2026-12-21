import { z } from "zod";
import { emailReferenceSchema, mediaReferenceSchema } from "./urlTypes";

export const teacherInputSchema = z.object({
  name: z.string().min(1).max(200),
  role: z.string().max(300).default(""),
  email: emailReferenceSchema(200).default(null),
  room: z.string().max(200).nullable().default(null),
  photo: mediaReferenceSchema(1000).nullable().default(null),
  sortOrder: z.number().int().min(0).default(0),
  published: z.boolean().default(true),
});

export const teacherUpdateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  role: z.string().max(300).optional(),
  email: emailReferenceSchema(200).optional(),
  room: z.string().max(200).nullable().optional(),
  photo: mediaReferenceSchema(1000).nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
  published: z.boolean().optional(),
});
