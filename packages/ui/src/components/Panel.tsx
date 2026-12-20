import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type PanelVariant = "admin" | "card";
export type PanelTag = "section" | "div" | "article";

const VARIANTS: Record<PanelVariant, string> = {
  admin: "rounded-xl border border-line-soft bg-surface p-5",
  card: "rounded-2xl border border-petrikline bg-petrikcard",
};

export function panelClass(variant: PanelVariant = "admin", className?: string): string {
  return cn(VARIANTS[variant], className);
}

export interface PanelProps {
  variant?: PanelVariant;
  as?: PanelTag;
  className?: string;
  children?: ReactNode;
}

export function Panel({ variant = "admin", as: Tag = "section", className, children }: PanelProps) {
  return <Tag className={panelClass(variant, className)}>{children}</Tag>;
}
