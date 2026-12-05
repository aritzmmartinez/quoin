import { Fragment } from "react";
import { useSearchParams } from "react-router";

import {
  groupPortfolioRows,
  nextSort,
  type PortfolioGrouping,
  type PortfolioRow,
  type Sort,
  type SortKey,
  useCopy,
  useFormat,
} from "~/lib";

import { SignedMoney } from "../SignedMoney";
import { TABLE_HEAD, TABLE_SCROLL } from "../ui/table";

import { COLUMNS, GRID_TEMPLATE, TABLE_MIN_WIDTH } from "./columns";
import { PortfolioRowItem } from "./PortfolioRowItem";
import { SortableHeader } from "./SortableHeader";

export function PortfolioTable({
  rows,
  sort,
  grouping,
  busy = false,
}: {
  rows: PortfolioRow[];
  sort: Sort;
  grouping: PortfolioGrouping;
  busy?: boolean;
}) {
  const t = useCopy();
  const { formatMoney, formatPercent } = useFormat();
  const [params] = useSearchParams();

  const hrefFor = (key: SortKey): string => {
    const next = nextSort(key, sort);
    const p = new URLSearchParams(params);
    p.set("sort", next.key);
    p.set("dir", next.dir);
    return `?${p.toString()}`;
  };

  return (
    <div
      aria-busy={busy}
      className={`${TABLE_SCROLL} transition-opacity ${busy ? "opacity-60" : ""}`}
    >
      <div className={TABLE_MIN_WIDTH}>
        <div role="row" className={`${TABLE_HEAD} ${GRID_TEMPLATE}`}>
          {COLUMNS.map((col) => (
            <SortableHeader
              key={col.key}
              label={t.portfolio.columns[col.key]}
              href={hrefFor(col.key)}
              align={col.align}
              active={sort.key === col.key}
              dir={sort.dir}
            />
          ))}
        </div>

        <ul>
          {grouping === "none"
            ? rows.map((row) => (
                <PortfolioRowItem key={row.instrumentId} row={row} />
              ))
            : groupPortfolioRows(rows).map((group) => (
                <Fragment key={group.group}>
                  <li className="flex items-baseline justify-between gap-4 border-b border-border-subtle px-3 pb-2 pt-6 text-[13px]">
                    <span className="flex items-baseline gap-2">
                      <span className="font-medium text-text">
                        {t.portfolio.groups[group.group]}
                      </span>
                      <span className="text-muted">
                        {t.portfolio.groupCount(group.rows.length)}
                        {group.weight !== null &&
                          ` · ${formatPercent(group.weight, 1)}`}
                      </span>
                    </span>
                    {group.marketValue !== null && (
                      <span className="flex items-baseline gap-5 font-mono">
                        <span className="text-body">
                          {formatMoney(group.marketValue)}
                        </span>
                        {group.unrealizedPnL !== null && (
                          <SignedMoney value={group.unrealizedPnL} />
                        )}
                      </span>
                    )}
                  </li>
                  {group.rows.map((row) => (
                    <PortfolioRowItem key={row.instrumentId} row={row} />
                  ))}
                </Fragment>
              ))}
        </ul>
      </div>
    </div>
  );
}
