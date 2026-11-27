import type { ReactNode } from "react";

export function ChartTooltipCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-36 flex-col gap-1 rounded-[14px] border border-tooltip-border bg-tooltip px-3.5 py-2.5 shadow-panel">
      <span className="text-[11px] text-muted">{title}</span>
      {children}
    </div>
  );
}
