import type { ReactNode } from "react";

export interface PageHeaderCrumb {
  label: string;
  href?: string;
}

export interface PageHeaderProps {
  variant?: "admin" | "hero";
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  intro?: ReactNode;
  breadcrumb?: PageHeaderCrumb[];
  cover?: { src: string; alt: string };
  isEnglish?: boolean;
  children?: ReactNode;
}

export function PageHeader({
  variant = "admin",
  eyebrow,
  title,
  subtitle,
  intro,
  breadcrumb = [],
  cover,
  isEnglish = false,
  children,
}: PageHeaderProps) {
  if (variant === "hero") {
    return (
      <header
        data-component="pageTitle"
        data-variant={cover ? "cover" : "default"}
        className="border-b border-petriklinesoft pt-10 pb-8 md:pt-14 md:pb-10"
      >
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-10">
          {breadcrumb.length > 0 ? (
            <nav aria-label={isEnglish ? "Breadcrumb" : "Morzsamenü"}>
              <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 font-body text-sm">
                {breadcrumb.map((item, index) => {
                  const last = index === breadcrumb.length - 1;
                  return (
                    <li key={`${item.label}-${index}`} className="flex items-center gap-2">
                      {index > 0 ? (
                        <span aria-hidden="true" className="text-petrikfaint">
                          /
                        </span>
                      ) : null}
                      {item.href && !last ? (
                        <a href={item.href} className="inline-flex min-h-6 items-center rounded-sm text-petrikaccentdark hover:underline">
                          {item.label}
                        </a>
                      ) : (
                        <span
                          aria-current={last ? "page" : undefined}
                          className="text-petrikfaint"
                        >
                          {item.label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          ) : null}
          <h1 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.02em] text-balance text-petrikink sm:text-4xl">
            {title}
          </h1>
          {intro ? (
            <p className="mt-4 max-w-prose text-base leading-relaxed text-petriksoft md:text-lg">
              {intro}
            </p>
          ) : null}
          {cover ? (
            <img
              src={cover.src}
              alt={cover.alt}
              className="mt-8 aspect-[16/6] w-full rounded-2xl object-cover"
            />
          ) : null}
        </div>
      </header>
    );
  }

  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <span className="text-xs font-semibold uppercase tracking-widest text-accent-dark">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="mt-1 font-display text-3xl font-semibold leading-tight tracking-[-0.02em]">
          {title}
        </h1>
        {subtitle ? <p className="mt-1.5 text-sm text-soft">{subtitle}</p> : null}
      </div>
      {children}
    </header>
  );
}
