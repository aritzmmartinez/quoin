import type { ReactNode } from "react";
import { Link } from "react-router";

import {
  DASH,
  type MovementRow,
  type PageInfo,
  useCopy,
  useFormat,
} from "~/lib";

import { InstrumentMark } from "../ui/InstrumentMark";
import { Pagination } from "../ui/Pagination";
import { TABLE_HEAD, TABLE_NUM, TABLE_ROW, TABLE_SCROLL } from "../ui/table";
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
  if (col.align === "right") return `${TABLE_NUM} text-right`;
  if (col.key === "date") return "truncate font-mono text-body";
  return "truncate";
}

export function MovementsTable({
  rows,
  info,
  showInstrument = true,
  toolbar,
}: {
  rows: MovementRow[];
  info: PageInfo;
  showInstrument?: boolean;
  /** The row above the table, where filters go when there are any. */
  toolbar?: ReactNode;
}) {
  const t = useCopy();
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
            {rows.map((row) => (
              <li key={row.id} className={`${TABLE_ROW} ${grid} min-h-15`}>
                {columns.map((col) => (
                  <span key={col.key} className={cellClass(col)}>
                    <Cell row={row} column={col.key} />
                  </span>
                ))}
              </li>
            ))}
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
        <span className="text-muted">{DASH}</span>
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
          <span className="truncate">{row.instrumentName}</span>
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
