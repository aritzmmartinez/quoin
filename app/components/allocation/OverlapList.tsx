import type { FundOverlapPair } from "~/core/projections";
import { cleanHoldingName, useCopy, useFormat } from "~/lib";

import { InstrumentMark } from "../ui/InstrumentMark";
import { MeterBar } from "../ui/MeterBar";
import type { OverlapFund } from "./OverlapPanel";

function FundName({ name }: { name: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <InstrumentMark
        instrument={{ type: "ETF", exposureKind: "EQUITY_FUND", name }}
      />
      <span className="truncate text-[14px] text-text">{name}</span>
    </span>
  );
}

export function OverlapList({
  funds,
  pairs,
}: {
  funds: readonly OverlapFund[];
  pairs: readonly FundOverlapPair[];
}) {
  const { formatPercent } = useFormat();
  const copy = useCopy().overlap;
  const nameOf = new Map(funds.map((fund) => [fund.id, fund.name]));
  const percent = (value: string) =>
    formatPercent(value, 1, { floorNonZero: true });

  const peak = pairs.reduce(
    (max, pair) => Math.max(max, Number(pair.overlap)),
    0,
  );

  return (
    <ul>
      {pairs.map((pair) => {
        const top = pair.contributors[0];
        return (
          <li
            key={`${pair.a}|${pair.b}`}
            className="grid min-w-0 grid-cols-[minmax(0,1fr)_72px] items-center gap-x-6 gap-y-3 border-t border-border-subtle py-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_84px]"
          >
            <span className="flex min-w-0 flex-col gap-2.5">
              <FundName name={nameOf.get(pair.a) ?? pair.a} />
              <FundName name={nameOf.get(pair.b) ?? pair.b} />
            </span>

            <span className="order-last col-span-2 flex min-w-0 flex-col gap-2 md:order-none md:col-span-1">
              <MeterBar
                className="h-2"
                segments={[
                  {
                    width: peak === 0 ? 0 : (Number(pair.overlap) / peak) * 100,
                    color: "var(--color-dn-1)",
                  },
                ]}
              />
              <span className="text-[12px] leading-snug text-muted">
                {pair.shared === 0 || top === undefined
                  ? copy.none
                  : copy.summary(
                      copy.shared(pair.shared),
                      cleanHoldingName(top.name),
                      percent(top.weight),
                    )}
              </span>
            </span>

            <span className="text-right font-mono text-[22px] font-light tracking-tight tabular-nums">
              {percent(pair.overlap)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
