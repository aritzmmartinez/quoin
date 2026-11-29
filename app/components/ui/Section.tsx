import type { ReactNode } from "react";

export function Section({
  title,
  label,
  actions,
  children,
  className = "",
}: {
  title?: ReactNode;
  label?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={label}
      className={`flex min-w-0 flex-col gap-4 border-t border-border-subtle pt-6 ${className}`}
    >
      {(title !== undefined || actions !== undefined) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title !== undefined && (
            <h2 className="text-[18px] font-medium tracking-tight">{title}</h2>
          )}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
