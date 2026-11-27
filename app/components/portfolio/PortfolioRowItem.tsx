import { Link } from "react-router";

import { DASH, type PortfolioRow, useCopy, useFormat } from "~/lib";

import { SignedMoney } from "../SignedMoney";
import { instrumentKindLabel } from "../instrument/instrument-label";
import { InstrumentMark } from "../ui/InstrumentMark";
import { ThesisChip } from "../ui/ThesisChip";
import { TABLE_NUM, TABLE_ROW } from "../ui/table";
import { GRID_TEMPLATE } from "./columns";

export function PortfolioRowItem({ row }: { row: PortfolioRow }) {
  const { formatMoney, formatPrice, formatQuantity, formatPercent } =
    useFormat();
  const t = useCopy();
  const subject = row.type
    ? { type: row.type, exposureKind: row.exposureKind, name: row.name }
    : null;

  return (
    <li>
      <Link
        to={`/instrument/${encodeURIComponent(row.instrumentId)}`}
        className={`${TABLE_ROW} ${GRID_TEMPLATE} hover:bg-surface-2/50`}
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
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate text-text">{row.name}</span>
              <ThesisChip thesis={row.thesis} />
            </span>
            <span className="truncate text-[12px] text-muted">
              {subject ? instrumentKindLabel(t, subject) : row.instrumentId}
            </span>
          </span>
        </span>
        <span className={`${TABLE_NUM} text-right text-body`}>
          {formatQuantity(row.quantity)}
        </span>
        <span className={`${TABLE_NUM} text-right text-body`}>
          {formatPrice(row.averageCost)}
        </span>
        <span className={`${TABLE_NUM} text-right text-body`}>
          {formatMoney(row.costBasis)}
        </span>
        <span className={`${TABLE_NUM} text-right`}>
          {row.marketValue !== null ? formatMoney(row.marketValue) : DASH}
        </span>
        <span className={`${TABLE_NUM} text-right`}>
          {row.unrealizedPnL !== null ? (
            <SignedMoney value={row.unrealizedPnL} />
          ) : (
            DASH
          )}
        </span>
        <span className={`${TABLE_NUM} text-right text-muted`}>
          {row.weight !== null ? formatPercent(row.weight) : DASH}
        </span>
      </Link>
    </li>
  );
}
