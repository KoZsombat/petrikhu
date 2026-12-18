import type { ReactNode } from "react";
import { eyebrow as eyebrowClass, pageTitle } from "../lib/ui";

interface Props {
  eyebrow: string;
  title: string;
  subtitle: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ eyebrow, title, subtitle, children }: Props) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <span className={eyebrowClass}>{eyebrow}</span>
        <h1 className={`mt-1 ${pageTitle}`}>{title}</h1>
        <p className="mt-1.5 text-[14.5px] text-soft">{subtitle}</p>
      </div>
      {children}
    </header>
  );
}
