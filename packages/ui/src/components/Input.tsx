import type { ComponentPropsWithRef } from "react";
import { cn } from "../lib/cn";

export type ControlVariant = "admin" | "web";

const INPUT: Record<ControlVariant, string> = {
  admin:
    "w-full rounded-lg border border-line bg-cream px-3 py-2 text-sm text-ink outline-none transition focus:border-accent-dark focus:ring-2 focus:ring-accent-dark",
  web: "block min-h-11 w-full rounded-xl border border-petrikline bg-petrikcard px-4 py-2.5 text-base text-petrikink placeholder:text-petrikfaint focus:border-petrikaccent focus:outline-none focus:ring-2 focus:ring-petrikaccent/25",
};

export function inputClass(variant: ControlVariant = "admin", className?: string): string {
  return cn(INPUT[variant], className);
}

export interface InputProps extends ComponentPropsWithRef<"input"> {
  variant?: ControlVariant;
}

export function Input({ variant = "admin", className, ...props }: InputProps) {
  return <input className={inputClass(variant, className)} {...props} />;
}
