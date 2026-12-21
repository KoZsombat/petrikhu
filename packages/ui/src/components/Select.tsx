import type { ComponentPropsWithRef } from "react";
import { inputClass, type ControlVariant } from "./Input";

export interface SelectProps extends ComponentPropsWithRef<"select"> {
  variant?: ControlVariant;
}

export function Select({ variant = "admin", className, ...props }: SelectProps) {
  return <select className={inputClass(variant, className)} {...props} />;
}
