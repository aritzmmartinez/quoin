import { Link } from "react-router";

import { useCopy, useFormat } from "~/lib";

import { categoryFill } from "../charts/palette";
import { Icon } from "../ui/icons";
import { Section } from "../ui/Section";

export interface AllocationRow {
  category: string;
  label: string;
  value: string;
  weight: string;
}

export function AllocationCard({
  rows,
  className = "",
}: {
  rows: readonly AllocationRow[];
  className?: string;
}) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  const a = t.summary.allocation;

  return (
    <Section
      title={a.title}
      label={a.title}
      className={className}
      actions={
        <Link
          to="/allocation"
          aria-label={a.link}
          className="flex size-9 items-center justify-center rounded-full border border-border text-body transition-colors hover:bg-surface-2 hover:text-text"
        >
          <Icon.open size={16} />
        </Link>
      }
    >
      {rows.length === 0 ? (
        <p className="py-8 text-[13px] text-muted">{a.empty}</p>
      ) : (
        <>
          <div aria-hidden className="flex h-32 gap-1.5">
            {rows.map((row, index) => {
              const fill = categoryFill(index);
              return (
                <span
                  key={row.category}
                  className={`min-w-1.5 rounded-2xl ${fill.hatched ? "hatch ring-1 ring-inset ring-muted" : ""}`}
                  style={{
                    flexGrow: Math.max(Number(row.weight), 0),
                    backgroundColor: fill.color,
                  }}
                />
              );
            })}
          </div>
          <ul className="flex flex-col gap-3 text-[14px]">
            {rows.map((row, index) => {
              const fill = categoryFill(index);
              return (
                <li key={row.category} className="flex items-center gap-2.5">
                  <span
                    aria-hidden
                    className={`size-2.5 shrink-0 rounded-full ${fill.hatched ? "hatch ring-1 ring-inset ring-muted" : ""}`}
                    style={{ backgroundColor: fill.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-body">
                    {row.label}
                  </span>
                  <span className="font-mono text-[12px] text-muted">
                    {formatMoney(row.value)}
                  </span>
                  <span className="w-14 text-right font-mono">
                    {formatPercent(row.weight)}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Section>
  );
}
