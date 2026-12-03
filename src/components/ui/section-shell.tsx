import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SectionShellProps = {
  id?: string;
  eyebrow?: string;
  title: string;
  heading?: "h1" | "h2";
  description?: string;
  action?: ReactNode;
  align?: "left" | "center";
  className?: string;
  innerClassName?: string;
  headerClassName?: string;
  childrenClassName?: string;
  children?: ReactNode;
};

export function SectionShell({
  id,
  eyebrow,
  title,
  heading: Heading = "h2",
  description,
  action,
  align = "left",
  className,
  innerClassName,
  headerClassName,
  childrenClassName,
  children,
}: SectionShellProps) {
  const isCentered = align === "center";

  return (
    <section id={id} className={cn("section-space", className)}>
      <div className={cn("site-container", innerClassName)}>
        <div
          className={cn(
            "flex flex-col gap-2.5 sm:gap-4",
            isCentered
              ? "mx-auto max-w-3xl items-center text-center"
              : "lg:flex-row lg:items-end lg:justify-between",
            headerClassName,
          )}
        >
          <div className={cn("space-y-2 sm:space-y-3", !isCentered && "max-w-3xl")}>
            {eyebrow ? (
              <span className="eyebrow">
                {eyebrow}
              </span>
            ) : null}
            <Heading className="section-title max-w-4xl text-[color:var(--foreground)]">
              {title}
            </Heading>
            {description ? (
              <p className="body-lead max-w-2xl text-[var(--muted-2)]">
                {description}
              </p>
            ) : null}
          </div>
          {!isCentered && action ? <div className="shrink-0 pt-1 max-sm:w-full">{action}</div> : null}
          {isCentered && action ? <div className="pt-1 max-sm:w-full">{action}</div> : null}
        </div>
        {children ? <div className={cn("mt-[clamp(1.15rem,2.6vw,2.1rem)]", childrenClassName)}>{children}</div> : null}
      </div>
    </section>
  );
}
