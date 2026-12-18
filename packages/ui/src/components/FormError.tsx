import type { ReactNode } from "react";
import { cn } from "../lib/cn";

const FORM_ERROR =
  "rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-[13px] text-danger";

export interface FormErrorProps {
  children?: ReactNode;
  className?: string;
  id?: string;
  role?: string;
}

export function FormError({ children, className, id, role = "alert" }: FormErrorProps) {
  if (!children) return null;
  return (
    <p id={id} className={cn(FORM_ERROR, className)} role={role}>
      {children}
    </p>
  );
}
