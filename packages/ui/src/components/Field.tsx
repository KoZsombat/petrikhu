import type { ReactNode } from "react";
import { cn } from "../lib/cn";

const FIELD = "flex flex-col gap-1.5 text-[12.5px] font-semibold text-soft";
const FIELD_ERROR = "text-xs font-medium text-danger";

export function fieldClass(className?: string): string {
  return cn(FIELD, className);
}

export interface FieldErrorProps {
  message?: string | null;
  id?: string;
}

export function FieldError({ message, id }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p id={id} className={FIELD_ERROR} role="alert">
      {message}
    </p>
  );
}

export interface FieldProps {
  label: ReactNode;
  children: ReactNode;
  error?: string | null;
  errorId?: string;
  className?: string;
  as?: "label" | "div";
  htmlFor?: string;
}

export function Field({
  label,
  children,
  error,
  errorId,
  className,
  as = "label",
  htmlFor,
}: FieldProps) {
  const content = (
    <>
      <span>{label}</span>
      {children}
      <FieldError id={errorId} message={error} />
    </>
  );

  if (as === "div") return <div className={fieldClass(className)}>{content}</div>;
  return (
    <label htmlFor={htmlFor} className={fieldClass(className)}>
      {content}
    </label>
  );
}
