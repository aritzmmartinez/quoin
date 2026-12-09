import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";

import {
  brokerOf,
  DASH,
  type MovementRow,
  type PageInfo,
  useCopy,
  useFormat,
} from "~/lib";

import { InstrumentMark } from "../ui/InstrumentMark";
import { Pagination } from "../ui/Pagination";
import {
  TABLE_HEAD,
  TABLE_MONO,
  TABLE_NUM,
  TABLE_ROW,
  TABLE_SCROLL,
} from "../ui/table";
import {
  movementColumns,
  movementsGrid,
  movementsMinWidth,
  type MovementColumnDef,
  type MovementColumnKey,
} from "./columns";

const CHIP =
  "inline-flex h-6.5 max-w-full items-center truncate rounded-full border border-border px-2.5 text-[12px] text-body";

function cellClass(col: MovementColumnDef): string {
  if (col.align === "right") return `${TABLE_NUM}`;
  if (col.key === "date") return `truncate text-body ${TABLE_MONO}`;
  return "truncate";
}

export function MovementsTable({
  rows,
  info,
  showInstrument = true,
  toolbar,
  monthNets,
}: {
  rows: (MovementRow & { period?: string })[];
  info: PageInfo;
  showInstrument?: boolean;
  toolbar?: ReactNode;
  monthNets?: Readonly<Record<string, string>>;
}) {
  const t = useCopy();
  const { formatPeriod, formatSignedMoney } = useFormat();
  const copy = t.movements;
  const columns = movementColumns(showInstrument);
  const grid = movementsGrid(showInstrument);

  if (rows.length === 0) {
    return <p className="pb-6 pt-2 text-[13px] text-muted">{copy.empty}</p>;
  }

  return (
    <>
      {toolbar && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
          {toolbar}
        </div>
      )}
      <div className={TABLE_SCROLL}>
        <div className={movementsMinWidth(showInstrument)}>
          <div role="row" className={`${TABLE_HEAD} ${grid}`}>
            {columns.map((col) => (
              <span
                key={col.key}
                className={col.align === "right" ? "text-right" : undefined}
              >
                {copy.columns[col.key]}
              </span>
            ))}
          </div>

          <ul>
            {rows.map((row, index) => {
              const period = row.period;
              const net =
                period === undefined ? undefined : monthNets?.[period];
              const opens =
                net !== undefined && rows[index - 1]?.period !== period;
              return (
                <Fragment key={row.id}>
                  {opens && period !== undefined && (
                    <li className="flex items-baseline justify-between gap-4 border-b border-border-subtle px-3 pb-2 pt-6 text-[13px]">
                      <span className="font-medium text-text first-letter:uppercase">
                        {formatPeriod(period)}
                      </span>
                      <span className="flex items-baseline gap-2 text-muted">
                        {copy.monthNet}
                        <span className="font-mono text-body">
                          {formatSignedMoney(net).text}
                        </span>
                      </span>
                    </li>
                  )}
                  <li className={`${TABLE_ROW} ${grid}`}>
                    {columns.map((col) => (
                      <span key={col.key} className={cellClass(col)}>
                        <Cell row={row} column={col.key} />
                      </span>
                    ))}
                  </li>
                </Fragment>
              );
            })}
          </ul>
        </div>
      </div>

      {rows.some((row) => row.swap) && (
        <p className="pt-3 text-[12px] text-muted">{copy.swapNote}</p>
      )}

      <Pagination info={info} />
    </>
  );
}

function Cell({
  row,
  column,
}: {
  row: MovementRow;
  column: MovementColumnKey;
}) {
  const { formatMoney, formatPrice, formatQuantity, formatInstant } =
    useFormat();
  const t = useCopy();
  switch (column) {
    case "date":
      return <>{formatInstant(row.t)}</>;

    case "type":
      if (row.swap)
        return (
          <span className="block min-w-0">
            <span className={CHIP}>{t.movements.swapType}</span>
            {row.swapRoute && (
              <span className="mt-1 block truncate text-[12px] leading-snug text-muted">
                {row.swapRoute}
              </span>
            )}
          </span>
        );
      return (
        <span className={CHIP}>
          {row.inKind && (row.type === "BUY" || row.type === "DIVIDEND")
            ? t.movements.inKindTypes[row.type]
            : t.movements.types[row.type]}
        </span>
      );

    case "instrument":
      return row.instrumentId === null ? (
        <span className="flex min-w-0 flex-col">
          <span className="text-muted">{DASH}</span>
          <Broker source={row.source} />
        </span>
      ) : (
        <Link
          to={`/instrument/${row.instrumentId}`}
          className="flex min-w-0 items-center gap-3 text-text transition-colors hover:underline"
        >
          <InstrumentMark
            instrument={{
              type: row.instrumentType ?? "ETF",
              exposureKind: row.instrumentType ? row.exposureKind : null,
              name: row.instrumentName ?? "",
            }}
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{row.instrumentName}</span>
            <Broker source={row.source} />
          </span>
        </Link>
      );

    case "quantity":
      return <>{row.quantity === null ? DASH : formatQuantity(row.quantity)}</>;

    case "price":
      return <>{row.price === null ? DASH : formatPrice(row.price)}</>;

    case "costs":
      return (
        <span className="text-muted">
          {row.costs === null || Number(row.costs) === 0
            ? DASH
            : formatMoney(row.costs)}
        </span>
      );

    case "amount":
      if (row.swap && row.amount !== null)
        return (
          <span className="text-muted" title={t.movements.swapAmountLabel}>
            <span className="sr-only">{t.movements.swapAmountLabel}: </span>
            {formatMoney(row.amount)}
          </span>
        );
      return row.amount === null ? (
        <span
          className="whitespace-nowrap text-muted"
          title={t.movements.noRate(row.currency)}
          aria-label={t.movements.noRate(row.currency)}
        >
          {DASH} {t.movements.noRateLabel}
        </span>
      ) : (
        <span>{formatMoney(row.amount)}</span>
      );
  }
}

function Broker({ source }: { source: string }) {
  const t = useCopy();
  const broker = brokerOf(source);
  if (broker === null) return null;
  return (
    <span className="truncate text-[12px] text-muted">
      {t.movements.brokers[broker]}
    </span>
  );
}
