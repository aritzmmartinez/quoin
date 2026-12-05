import { Link } from "react-router";

import type { InstrumentType, ExposureKind, Thesis } from "~/core/domain";
import { useCopy, useFormat } from "~/lib";

import { instrumentKindLabel } from "../instrument/instrument-label";
import { buttonClass } from "../ui/Button";
import { InstrumentMark } from "../ui/InstrumentMark";
import { Section } from "../ui/Section";
import { ThesisChip } from "../ui/ThesisChip";
import { signClass, signedPercent } from "../ui/signed";
import {
  TABLE_CELLS,
  TABLE_DIVIDER,
  TABLE_HEAD,
  TABLE_HOVER,
  TABLE_NUM,
  TABLE_SCROLL,
} from "../ui/table";

export interface TopPositionRow {
  instrumentId: string;
  name: string;
  type: InstrumentType;
  exposureKind: ExposureKind | null;
  thesis: Thesis | null;
  marketValue: string;
  weight: string;
  unrealizedPnLPct: string | null;
}

const GRID = "grid-cols-[minmax(0,1fr)_72px_120px_88px]";

export function TopPositionsCard({
  rows,
  count,
  className = "",
}: {
  rows: readonly TopPositionRow[];
  count: number;
  className?: string;
}) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  const c = t.summary.top;

  return (
    <Section
      title={c.title}
      label={c.title}
      className={className}
      actions={
        <span className="flex items-center gap-4">
          <span className="text-[13px] text-muted">{c.count(count)}</span>
          <Link to="/portfolio" className={buttonClass()}>
            {c.link}
          </Link>
        </span>
      }
    >
      {rows.length === 0 ? (
        <p className="py-8 text-[13px] text-muted">{c.empty}</p>
      ) : (
        <div className={TABLE_SCROLL}>
          <div className="min-w-150">
            <div className={`${TABLE_HEAD} ${GRID}`}>
              <span>{t.portfolio.columns.name}</span>
              <span className="text-right">{t.portfolio.columns.weight}</span>
              <span className="text-right">
                {t.portfolio.columns.marketValue}
              </span>
              <span className="text-right">
                {t.portfolio.columns.unrealizedPnL}
              </span>
            </div>
            <ul>
              {rows.map((row) => (
                <li key={row.instrumentId} className={TABLE_DIVIDER}>
                  <Link
                    to={`/instrument/${encodeURIComponent(row.instrumentId)}`}
                    className={`${TABLE_CELLS} ${TABLE_HOVER} ${GRID}`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <InstrumentMark instrument={row} />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex h-5 min-w-0 items-center gap-2">
                          <span className="truncate text-text">{row.name}</span>
                          <ThesisChip thesis={row.thesis} />
                        </span>
                        <span className="truncate text-[12px] text-muted">
                          {instrumentKindLabel(t, row)}
                        </span>
                      </span>
                    </span>
                    <span className={`${TABLE_NUM} text-body`}>
                      {formatPercent(row.weight)}
                    </span>
                    <span className={`${TABLE_NUM}`}>
                      {formatMoney(row.marketValue)}
                    </span>
                    <span
                      className={`${TABLE_NUM} ${signClass(row.unrealizedPnLPct)}`}
                    >
                      {signedPercent(formatPercent, row.unrealizedPnLPct)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Section>
  );
}
