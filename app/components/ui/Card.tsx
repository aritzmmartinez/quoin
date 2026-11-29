import type { ReactNode } from "react";

/** A surface, for the few places one means something: a chart area, a drop zone. */
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-chart border border-border-subtle bg-surface ${className}`}
    >
      {children}
    </div>
  );
}
