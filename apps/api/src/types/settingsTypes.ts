import { z } from "zod";

export const DEFAULT_STUDENT_COUNT = "1178";

export const settingsInputSchema = z.object({
  students: z.string().trim().min(1, "Student count is required").max(32),
});

export type SettingsInput = z.infer<typeof settingsInputSchema>;
