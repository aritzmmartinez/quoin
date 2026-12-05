import { Link } from "react-router";

import { DASH, type PortfolioRow, useCopy, useFormat } from "~/lib";

import { SignedMoney } from "../SignedMoney";
import { instrumentKindLabel } from "../instrument/instrument-label";
import { InstrumentMark } from "../ui/InstrumentMark";
import { signClass } from "../ui/signed";
import { ThesisChip } from "../ui/ThesisChip";
import {
  TABLE_CELLS,
  TABLE_DIVIDER,
  TABLE_HOVER,
  TABLE_NUM,
} from "../ui/table";
import { GRID_TEMPLATE } from "./columns";

export function PortfolioRowItem({ row }: { row: PortfolioRow }) {
  const { formatMoney, formatPrice, formatQuantity, formatPercent } =
    useFormat();
  const t = useCopy();
  const subject = row.type
    ? { type: row.type, exposureKind: row.exposureKind, name: row.name }
    : null;

  return (
    <li className={TABLE_DIVIDER}>
      <Link
        to={`/instrument/${encodeURIComponent(row.instrumentId)}`}
        className={`${TABLE_CELLS} ${TABLE_HOVER} ${GRID_TEMPLATE}`}
      >
        <span className="flex min-w-0 items-center gap-3">
          {subject ? (
            <InstrumentMark instrument={subject} />
          ) : (
            <InstrumentMark
              instrument={{ type: "ETF", exposureKind: null, name: row.name }}
            />
          )}
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex h-5 min-w-0 items-center gap-2">
              <span className="truncate text-text">{row.name}</span>
              <ThesisChip thesis={row.thesis} />
            </span>
            <span className="truncate text-[12px] text-muted">
              {subject ? instrumentKindLabel(t, subject) : row.instrumentId}
            </span>
          </span>
        </span>
        <span className={`${TABLE_NUM} text-body`}>
          {formatQuantity(row.quantity)}
        </span>
        <span className={`${TABLE_NUM} text-body`}>
          {row.price !== null ? formatPrice(row.price) : DASH}
        </span>
        <span className={`${TABLE_NUM} text-body`}>
          {formatPrice(row.averageCost)}
        </span>
        <span className={`${TABLE_NUM}`}>
          {row.marketValue !== null ? formatMoney(row.marketValue) : DASH}
        </span>
        <span className={`${TABLE_NUM}`}>
          {row.unrealizedPnL !== null ? (
            <SignedMoney value={row.unrealizedPnL} />
          ) : (
            DASH
          )}
        </span>
        <span className={`${TABLE_NUM} ${signClass(row.returnPct)}`}>
          {row.returnPct !== null
            ? formatPercent(row.returnPct, 1, { signed: true })
            : DASH}
        </span>
      </Link>
    </li>
  );
}
