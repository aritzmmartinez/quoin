import { Link } from "react-router";

import { type OpportunityRow, useCopy, useFormat } from "~/lib";

import { SignedMoney } from "../SignedMoney";
import {
  TABLE_CELLS,
  TABLE_DIVIDER,
  TABLE_HEAD,
  TABLE_HOVER,
  TABLE_NUM,
  TABLE_SCROLL,
} from "../ui/table";

const GRID = "grid-cols-[minmax(160px,2fr)_repeat(4,minmax(104px,1fr))]";
const MIN_WIDTH = "min-w-[680px]";

export function OpportunityTable({
  rows,
}: {
  rows: readonly OpportunityRow[];
}) {
  const { formatMoney } = useFormat();
  const t = useCopy().opportunity.table;

  return (
    <div className={TABLE_SCROLL}>
      <div className={MIN_WIDTH}>
        <div role="row" className={`${TABLE_HEAD} ${GRID}`}>
          <span>{t.instrument}</span>
          <span className="text-right">{t.contributed}</span>
          <span className="text-right">{t.real}</span>
          <span className="text-right">{t.benchmark}</span>
          <span className="text-right">{t.difference}</span>
        </div>

        <ul>
          {rows.map((row) => (
            <li key={row.instrumentId} className={TABLE_DIVIDER}>
              <Link
                to={`/instrument/${encodeURIComponent(row.instrumentId)}`}
                className={`${TABLE_CELLS} ${TABLE_HOVER} ${GRID}`}
              >
                <span className="truncate text-text">{row.name}</span>
                <span className={`${TABLE_NUM} text-body`}>
                  {formatMoney(row.contributed)}
                </span>
                <span className={`${TABLE_NUM} text-body`}>
                  {formatMoney(row.realValue)}
                </span>
                <span className={`${TABLE_NUM} text-body`}>
                  {formatMoney(row.benchmarkValue)}
                </span>
                <span className={`${TABLE_NUM}`}>
                  <SignedMoney value={row.difference} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
