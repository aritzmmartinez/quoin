import { Link, useSearchParams } from "react-router";

import {
  DASH,
  nextRealizedSort,
  PAGE_PARAM,
  type PageInfo,
  type RealizedRow,
  type RealizedSort,
  type RealizedSortKey,
  type RealizedTotals,
  type RealizedYearPage,
  useCopy,
  useFormat,
} from "~/lib";

import { SignedMoney } from "../SignedMoney";
import { Pagination } from "../ui/Pagination";
import { ThesisChip } from "../ui/ThesisChip";
import { signClass, signedPercent } from "../ui/signed";
import { SortableHeader } from "../portfolio/SortableHeader";
import {
  TABLE_BAND,
  TABLE_CELLS,
  TABLE_DIVIDER,
  TABLE_HEAD,
  TABLE_HOVER,
  TABLE_MONO,
  TABLE_NUM,
  TABLE_SCROLL,
} from "../ui/table";
import { REALIZED_COLUMNS, REALIZED_GRID, REALIZED_MIN_WIDTH } from "./columns";

export function RealizedTable({
  years,
  page,
  yearCount,
  totals,
  sort,
  busy = false,
}: {
  years: RealizedYearPage[];
  page: PageInfo;
  yearCount: number;
  totals: RealizedTotals;
  sort: RealizedSort;
  busy?: boolean;
}) {
  const t = useCopy();
  const [params] = useSearchParams();

  const hrefFor = (key: RealizedSortKey): string => {
    const next = nextRealizedSort(key, sort);
    const p = new URLSearchParams(params);
    p.set("sort", next.key);
    p.set("dir", next.dir);
    p.delete(PAGE_PARAM);
    return `?${p.toString()}`;
  };

  return (
    <>
    <div
      aria-busy={busy}
      className={`${TABLE_SCROLL} transition-opacity ${busy ? "opacity-60" : ""}`}
    >
      <div className={REALIZED_MIN_WIDTH}>
        <div role="row" className={`${TABLE_HEAD} ${REALIZED_GRID}`}>
          {REALIZED_COLUMNS.map((col) => (
            <SortableHeader
              key={col.key}
              label={t.realized.columns[col.key]}
              href={hrefFor(col.key)}
              align={col.align}
              active={sort.key === col.key}
              dir={sort.dir}
            />
          ))}
        </div>

        {years.map((year) => (
          <section key={year.year}>
            <TotalsBand
              label={
                year.continued
                  ? `${year.year} · ${t.realized.continued}`
                  : String(year.year)
              }
              totals={year.totals}
              className="pt-6 text-muted"
            />
            <ul>
              {year.rows.map((row) => (
                <RealizedRowItem key={row.id} row={row} />
              ))}
            </ul>
          </section>
        ))}

        {yearCount > 1 && (
          <TotalsBand
            label={t.realized.total}
            totals={totals}
            className="border-t border-border text-text"
          />
        )}
      </div>
    </div>
    <Pagination info={page} />
    </>
  );
}

function TotalsBand({
  label,
  totals,
  className = "",
}: {
  label: string;
  totals: RealizedTotals;
  className?: string;
}) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  return (
    <div
      className={`${TABLE_BAND} ${REALIZED_GRID} border-b border-border-subtle font-mono text-[13px] ${className}`}
    >
      <span className="col-span-2 flex min-w-0 items-baseline gap-4">
        <span className="whitespace-nowrap font-semibold text-text">{label}</span>
        <span className="truncate">{t.realized.sales(totals.count)}</span>
      </span>
      <span />
      <span />
      <span className={`${TABLE_NUM}`}>
        {formatMoney(totals.grossAmount)}
      </span>
      <span className={`${TABLE_NUM}`}>
        {formatMoney(totals.fees)}
      </span>
      <span className={`${TABLE_NUM}`}>
        {formatMoney(totals.costBasis)}
      </span>
      <span className={`${TABLE_NUM}`}>
        <SignedMoney value={totals.realizedPnL} />
      </span>
      <span className={`${TABLE_NUM} ${signClass(totals.returnPct)}`}>
        {signedPercent(formatPercent, totals.returnPct)}
      </span>
      <span />
    </div>
  );
}

function RealizedRowItem({ row }: { row: RealizedRow }) {
  const {
    formatMoney,
    formatPrice,
    formatQuantity,
    formatInstant,
    formatPercent,
  } = useFormat();
  const t = useCopy();
  return (
    <li className={TABLE_DIVIDER}>
      <Link
        to={`/instrument/${encodeURIComponent(row.instrumentId)}`}
        className={`${TABLE_CELLS} ${TABLE_HOVER} ${REALIZED_GRID}`}
      >
        <span className={`${TABLE_MONO} text-muted`}>
          {formatInstant(row.t)}
        </span>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-text">
              {row.name}
            </span>
            <ThesisChip thesis={row.thesis} />
          </div>
          <div className="mt-1 font-mono text-[11px] text-muted">
            {row.instrumentId}
          </div>
        </div>

        <span className={`${TABLE_NUM}`}>
          {formatQuantity(row.quantity)}
        </span>
        <span className={`${TABLE_NUM}`}>
          {row.price === null ? DASH : formatPrice(row.price)}
        </span>
        <span className={`${TABLE_NUM}`}>
          {formatMoney(row.grossAmount)}
        </span>
        <span className={`${TABLE_NUM} font-normal text-muted`}>
          {Number(row.fees) === 0 ? DASH : formatMoney(row.fees)}
        </span>
        <span className={`${TABLE_NUM}`}>
          {formatMoney(row.costBasis)}
        </span>
        <span className={`${TABLE_NUM}`}>
          <SignedMoney value={row.realizedPnL} />
        </span>
        <span className={`${TABLE_NUM} ${signClass(row.returnPct)}`}>
          {signedPercent(formatPercent, row.returnPct)}
        </span>
        <span className={`${TABLE_NUM} font-normal text-muted`}>
          {row.holdingDays === null ? DASH : t.realized.days(row.holdingDays)}
        </span>
      </Link>
    </li>
  );
}
