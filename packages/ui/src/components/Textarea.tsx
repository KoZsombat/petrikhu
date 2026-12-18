import type { ComponentPropsWithRef } from "react";
import { cn } from "../lib/cn";
import { inputClass, type ControlVariant } from "./Input";

export interface TextareaProps extends ComponentPropsWithRef<"textarea"> {
  variant?: ControlVariant;
}

export function Textarea({ variant = "admin", className, ...props }: TextareaProps) {
  return <textarea className={inputClass(variant, cn("resize-y", className))} {...props} />;
}
