import { z } from "zod";

export const boolEnv = (defaultValue: "true" | "false") =>
  z
    .enum(["true", "false"])
    .default(defaultValue)
    .transform((value) => value === "true");

export const optionalTrimmed = z
  .string()
  .optional()
  .transform((value) => (value?.trim() ? value.trim() : undefined));
