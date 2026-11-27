import type { FundOverlapPair } from "~/core/projections";
import { useCopy, useFormat } from "~/lib";

import { MeterBar } from "../ui/MeterBar";
import type { OverlapFund } from "./OverlapPanel";

const SHOWN = 3;

export function OverlapList({
  funds,
  pairs,
}: {
  funds: readonly OverlapFund[];
  pairs: readonly FundOverlapPair[];
}) {
  const { formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.overlap;
  const nameOf = new Map(funds.map((fund) => [fund.id, fund.name]));

  const peak = pairs.reduce(
    (max, pair) => Math.max(max, Number(pair.overlap)),
    0,
  );

  return (
    <ul>
      {pairs.map((pair) => (
        <li
          key={`${pair.a}|${pair.b}`}
          className="min-w-0 border-t border-border-subtle py-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div className="min-w-0 text-[15px] text-text">
              {copy.contributorPair(
                nameOf.get(pair.a) ?? pair.a,
                nameOf.get(pair.b) ?? pair.b,
              )}
            </div>
            <div className="font-mono text-[22px] font-light tracking-tight">
              {formatPercent(pair.overlap, 1, { floorNonZero: true })}
            </div>
          </div>

          <div className="mt-3">
            <MeterBar
              className="h-2.5"
              segments={[
                {
                  width: peak === 0 ? 0 : (Number(pair.overlap) / peak) * 100,
                  color: "var(--color-dn-1)",
                },
              ]}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[12px] text-muted">
            <span>
              {pair.shared === 0 ? copy.none : copy.shared(pair.shared)}
            </span>
            {pair.contributors.length > 0 && (
              <span className="min-w-0 truncate">
                {copy.top}:{" "}
                {pair.contributors
                  .slice(0, SHOWN)
                  .map(
                    (contributor) =>
                      `${contributor.name} ${formatPercent(contributor.weight, 1, { floorNonZero: true })}`,
                  )
                  .join(" · ")}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
