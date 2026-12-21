import type { ComponentPropsWithRef } from "react";
import { cn } from "../lib/cn";

export type ControlVariant = "admin" | "web";

const INPUT: Record<ControlVariant, string> = {
  admin:
    "w-full rounded-xl bg-cream px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-dark",
  web: "block min-h-11 w-full rounded-xl bg-petrikbg px-4 py-2.5 text-base text-petrikink placeholder:text-petrikfaint focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petrikaccentdark",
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
