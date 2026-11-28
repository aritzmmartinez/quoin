import type { FundOverlapPair } from "~/core/projections";
import { useFormat } from "~/lib";

import { Hint } from "../ui/Hint";
import { TABLE_SCROLL, TABLE_TD, TABLE_TH } from "../ui/table";
import type { OverlapFund } from "./OverlapPanel";

const MAX_INK = 36;

export function OverlapMatrix({
  funds,
  pairs,
}: {
  funds: readonly OverlapFund[];
  pairs: readonly FundOverlapPair[];
}) {
  const { formatPercent } = useFormat();

  const byPair = new Map<string, string>();
  for (const pair of pairs) {
    byPair.set(`${pair.a}|${pair.b}`, pair.overlap);
    byPair.set(`${pair.b}|${pair.a}`, pair.overlap);
  }

  const peak = pairs.reduce(
    (max, pair) => Math.max(max, Number(pair.overlap)),
    0,
  );
  const columns = funds.slice(0, -1);

  return (
    <div className={TABLE_SCROLL}>
      <table className="w-full min-w-100 border-collapse tabular-nums">
        <thead>
          <tr>
            <th className={TABLE_TH}>&nbsp;</th>
            {columns.map((fund, index) => (
              <th
                key={fund.id}
                scope="col"
                className={`${TABLE_TH} w-24 text-right font-mono`}
              >
                <Hint label={fund.name} name={fund.name}>
                  {index + 1}
                </Hint>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {funds.slice(1).map((row, at) => {
            const rowIndex = at + 1;
            return (
              <tr key={row.id} className="border-t border-border-subtle">
                <th
                  scope="row"
                  className={`${TABLE_TD} max-w-0 truncate text-left font-normal`}
                  title={row.name}
                >
                  <span className="mr-3 font-mono text-muted">
                    {rowIndex + 1}
                  </span>
                  {row.name}
                </th>
                {columns.map((column, columnIndex) => {
                  if (columnIndex >= rowIndex) {
                    return <td key={column.id} className={TABLE_TD} />;
                  }
                  const overlap = byPair.get(`${row.id}|${column.id}`) ?? "0";
                  const ink = peak > 0 ? (Number(overlap) / peak) * MAX_INK : 0;
                  return (
                    <td
                      key={column.id}
                      className={`${TABLE_TD} text-right font-mono`}
                      style={{
                        background: `color-mix(in oklab, var(--color-dn-1) ${ink}%, transparent)`,
                      }}
                    >
                      {formatPercent(overlap, 1, { floorNonZero: true })}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
