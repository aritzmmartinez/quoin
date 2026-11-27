import { type TargetRow, useCopy, useFormat } from "~/lib";

import { InstrumentMark } from "../ui/InstrumentMark";
import { TABLE_HEAD, TABLE_NUM, TABLE_ROW, TABLE_SCROLL } from "../ui/table";

const GRID = "grid-cols-[minmax(0,1fr)_128px_minmax(120px,200px)]";

export function TargetLines({ rows }: { rows: TargetRow[] }) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.target;
  const peak = rows.reduce((max, row) => Math.max(max, Number(row.weight)), 0);

  return (
    <div className={TABLE_SCROLL}>
      <div className="min-w-130">
        <div className={`${TABLE_HEAD} ${GRID}`}>
          <span>{copy.columns.instrument}</span>
          <span className="text-right">{copy.columns.amount}</span>
          <span className="text-right">{copy.columns.weight}</span>
        </div>
        <ul>
          {rows.map((row) => (
            <li key={row.instrumentId} className={`${TABLE_ROW} ${GRID}`}>
              <div className="flex min-w-0 items-center gap-3">
                <InstrumentMark
                  instrument={{
                    type: row.type ?? "ETF",
                    exposureKind: row.type ? row.exposureKind : null,
                    name: row.name,
                  }}
                />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-text">{row.name}</span>
                  <span className="flex min-w-0 items-center gap-2 text-[12px] text-muted">
                    <span className="truncate font-mono">
                      {row.instrumentId}
                    </span>
                    {(!row.known || !row.held) && (
                      <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px]">
                        {row.known ? copy.notHeld : copy.notImported}
                      </span>
                    )}
                  </span>
                </div>
              </div>
              <span className={`${TABLE_NUM} text-right`}>
                {formatMoney(row.monthlyAmount)}
              </span>
              <span className="flex items-center justify-end gap-3">
                <span
                  aria-hidden
                  className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-border-subtle sm:block"
                >
                  <span
                    className="block h-full rounded-full bg-dn-1"
                    style={{
                      width: `${peak === 0 ? 0 : (Number(row.weight) / peak) * 100}%`,
                    }}
                  />
                </span>
                <span className={`${TABLE_NUM} w-14 text-right text-body`}>
                  {formatPercent(row.weight)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
