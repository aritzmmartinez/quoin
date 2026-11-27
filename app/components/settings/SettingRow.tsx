import type { ReactNode } from "react";

export function SettingRow({
  label,
  hint,
  soon,
  detail,
  children,
}: {
  label: string;
  hint?: string;
  soon?: string;
  detail?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-16 flex-wrap items-center gap-x-6 gap-y-3 py-4 not-first:border-t not-first:border-border-subtle">
      <div className="flex min-w-48 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2 text-[14px] text-text">
          {label}
          {soon && (
            <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted">
              {soon}
            </span>
          )}
        </span>
        {hint && <span className="text-[12px] text-muted">{hint}</span>}
        {detail}
      </div>
      {children}
    </div>
  );
}
