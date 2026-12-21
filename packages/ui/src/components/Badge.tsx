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
  "inline-block rounded-full border border-line-soft bg-cream px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-soft";

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: BASE,
  live: `${BASE} border-accent/35 bg-tint text-accent-dark`,
  pending: `${BASE} border-warning/25 bg-warning-soft text-warning`,
  revision: `${BASE} border-danger/25 bg-danger-soft text-danger`,
  tag: "inline-block rounded-full border border-petrikline bg-petrikcard px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-petrikaccentdark",
  tagMuted:
    "inline-block rounded-full border border-petrikline bg-petrikcard px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-petrikfaint",
  outline: "inline-block rounded-full border border-petrikline px-2 py-0.5",
  category: "inline-block rounded-full bg-petriktint px-2.5 py-0.5 text-petrikaccentdark",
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
