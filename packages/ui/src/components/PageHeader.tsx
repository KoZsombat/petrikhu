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
        className="border-b border-petriklinesoft pt-10 pb-8 md:pt-16 md:pb-12"
      >
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-10">
          {breadcrumb.length > 0 ? (
            <nav aria-label={isEnglish ? "Breadcrumb" : "Morzsamenü"}>
              <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 font-body text-xs">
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
                        <a href={item.href} className="text-petrikaccentdark hover:underline">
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
          <h1 className="mt-5 font-display text-[32px] font-semibold leading-[1.1] tracking-[-0.02em] text-balance sm:text-[40px] md:text-[42px]">
            {title}
          </h1>
          {intro ? (
            <p className="mt-4 max-w-[66ch] text-[16.5px] leading-relaxed text-petriksoft md:text-[17px]">
              {intro}
            </p>
          ) : null}
          {cover ? (
            <img
              src={cover.src}
              alt={cover.alt}
              className="mt-8 aspect-[16/6] w-full rounded-lg object-cover"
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
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-dark">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="mt-1 font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.02em]">
          {title}
        </h1>
        {subtitle ? <p className="mt-1.5 text-[14.5px] text-soft">{subtitle}</p> : null}
      </div>
      {children}
    </header>
  );
}
