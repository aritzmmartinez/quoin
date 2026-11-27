import type { FundOverlapPair } from "~/core/projections";
import { useCopy, useFormat } from "~/lib";

import type { OverlapFund } from "./OverlapPanel";

const MAX_INK = 0.18;

export function OverlapMatrix({
  funds,
  pairs,
}: {
  funds: readonly OverlapFund[];
  pairs: readonly FundOverlapPair[];
}) {
  const { formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.overlap;

  const byPair = new Map<string, string>();
  for (const pair of pairs) {
    byPair.set(`${pair.a}|${pair.b}`, pair.overlap);
    byPair.set(`${pair.b}|${pair.a}`, pair.overlap);
  }

  const peak = pairs.reduce(
    (max, pair) => Math.max(max, Number(pair.overlap)),
    0,
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-[13px] text-muted">{copy.matrixHeader}</p>

      <div className="overflow-x-auto">
        <table className="w-full min-w-130 border-collapse text-[13px]">
          <thead>
            <tr>
              <th className="w-[38%] px-2 py-2 text-left font-normal text-muted">
                &nbsp;
              </th>
              {funds.map((fund, index) => (
                <th
                  key={fund.id}
                  scope="col"
                  title={fund.name}
                  className="px-2 py-2 text-right font-mono font-normal text-muted"
                >
                  {index + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {funds.map((row, rowIndex) => (
              <tr key={row.id} className="border-t border-border-subtle">
                <th
                  scope="row"
                  className="max-w-0 truncate px-2 py-3 text-left font-normal"
                  title={row.name}
                >
                  <span className="px-2 font-mono text-muted">
                    {rowIndex + 1}
                  </span>{" "}
                  {row.name}
                </th>

                {funds.map((column) => {
                  const overlap =
                    row.id === column.id
                      ? null
                      : (byPair.get(`${row.id}|${column.id}`) ?? null);

                  return (
                    <td
                      key={column.id}
                      className="relative px-2 py-3 text-right font-mono"
                    >
                      {overlap !== null && peak > 0 && (
                        <span
                          aria-hidden
                          className="absolute inset-y-1 inset-x-1 rounded-tile"
                          style={{
                            background: "var(--color-dn-1)",
                            opacity: (Number(overlap) / peak) * MAX_INK,
                          }}
                        />
                      )}
                      <span
                        className={`relative ${overlap === null ? "text-muted" : ""}`}
                      >
                        {overlap === null
                          ? "—"
                          : formatPercent(overlap, 1, { floorNonZero: true })}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[12px] leading-relaxed text-muted">
        {copy.matrixLegend}
      </p>
    </div>
  );
}
