import type { PeriodReturns } from "~/core/projections";
import { useCopy, useFormat } from "~/lib";

import { periodReturnTile, signClass } from "../ui/signed";
import { StatTile } from "../ui/StatTile";

export interface SummaryReturnsProps {
  period: PeriodReturns;
  pricedCount: number;
  openCount: number;
  realBasis?: boolean;
}

export function SummaryReturns({
  period,
}: Pick<SummaryReturnsProps, "period">) {
  const t = useCopy();
  const format = useFormat();
  const r = t.summary.returns;
  const twr = periodReturnTile(period, "twr", format, t);
  const mwr = periodReturnTile(period, "mwr", format, t);

  return (
    <>
      <StatTile
        label={r.twr}
        hint={twr.sub ? { name: r.twr, label: twr.sub } : undefined}
        value={twr.value}
        valueClass={signClass(twr.sign)}
      />
      <StatTile
        label={r.mwr}
        hint={mwr.sub ? { name: r.mwr, label: mwr.sub } : undefined}
        value={mwr.value}
        valueClass={signClass(mwr.sign)}
      />
    </>
  );
}

export function SummaryReturnsNote({
  pricedCount,
  openCount,
  realBasis = false,
}: Omit<SummaryReturnsProps, "period">) {
  const r = useCopy().summary.returns;
  return (
    <p className="text-[12px] leading-relaxed text-muted">
      {pricedCount < openCount && `${r.coverage(pricedCount, openCount)}. `}
      {r.note}
      {realBasis && ` ${r.nominal}`}
    </p>
  );
}
