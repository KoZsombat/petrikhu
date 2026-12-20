import type { ComponentPropsWithoutRef } from "react";
import { cn } from "../lib/cn";

export type BadgeVariant =
  | "neutral"
  | "live"
  | "pending"
  | "revision"
  | "tag"
  | "tagMuted"
  | "outline"
  | "category";

const BASE =
  "inline-block rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-soft";

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: BASE,
  live: `${BASE} bg-tint text-accent-dark`,
  pending: `${BASE} bg-warning-soft text-warning`,
  revision: `${BASE} bg-danger-soft text-danger`,
  tag: "inline-block rounded-full bg-petriktint px-3 py-1 text-xs font-medium text-petrikaccentdark",
  tagMuted:
    "inline-block rounded-full bg-petrikbg px-3 py-1 text-xs font-medium text-petrikfaint",
  outline: "inline-block rounded-full bg-petriktint px-2 py-0.5 text-xs font-medium text-petrikaccentdark",
  category: "inline-block rounded-full bg-petriktint px-2.5 py-0.5 text-xs font-medium text-petrikaccentdark",
};

export function badgeClass(variant: BadgeVariant = "neutral", className?: string): string {
  return cn(VARIANTS[variant], className);
}

export interface BadgeProps extends Omit<ComponentPropsWithoutRef<"span">, "className"> {
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ variant = "neutral", className, children, ...props }: BadgeProps) {
  return (
    <span className={badgeClass(variant, className)} {...props}>
      {children}
    </span>
  );
}
