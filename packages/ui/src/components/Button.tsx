import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import { cn } from "../lib/cn";

export type ButtonVariant = "primary" | "secondary" | "icon" | "iconDanger" | "accent";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-dark disabled:cursor-not-allowed disabled:opacity-55";
const ICON =
  "inline-flex size-8 items-center justify-center rounded-full border border-line bg-surface text-soft transition-colors hover:border-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-dark disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: `${BASE} border-accent bg-accent text-white hover:bg-accent-dark`,
  secondary: `${BASE} border-line bg-surface text-ink hover:border-accent hover:bg-tint`,
  icon: ICON,
  iconDanger: `${ICON} hover:border-danger hover:text-danger`,
  accent:
    "inline-flex items-center justify-center gap-2 rounded-full border-0 bg-petrikaccent px-5 py-2.5 text-sm font-semibold text-petrikcard transition-colors hover:bg-petrikaccentdark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petrikaccentdark",
};

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  block?: boolean;
  className?: string;
}

export function buttonClass({
  variant = "secondary",
  block = false,
  className,
}: ButtonStyleOptions = {}): string {
  const blockClass = block && variant !== "icon" && variant !== "iconDanger" ? "w-full py-2.5" : undefined;
  return cn(VARIANTS[variant], blockClass, className);
}

type ButtonAsButton = ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: undefined;
  variant?: ButtonVariant;
  block?: boolean;
};

type ButtonAsLink = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  variant?: ButtonVariant;
  block?: boolean;
};

export type ButtonProps = ButtonAsButton | ButtonAsLink;

export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant = "secondary", block = false, className, ...rest } = props;
    return <a className={buttonClass({ variant, block, className })} {...rest} />;
  }
  const { variant = "secondary", block = false, className, ...rest } = props;
  return <button className={buttonClass({ variant, block, className })} {...rest} />;
}
