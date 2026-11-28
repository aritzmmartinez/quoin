import type { PeriodReturns } from "~/core/projections";
import { useCopy, useFormat } from "~/lib";

import { periodReturnTile, signClass } from "../ui/signed";
import { StatTile } from "../ui/StatTile";

export function SummaryStats({
  openCost,
  period,
  pricedCount,
  openCount,
  realBasis,
}: {
  openCost: string;
  period: PeriodReturns;
  pricedCount: number;
  openCount: number;
  realBasis: boolean;
}) {
  const t = useCopy();
  const format = useFormat();
  const s = t.summary.stats;
  const r = t.summary.returns;
  const extra = [
    pricedCount < openCount ? `${r.coverage(pricedCount, openCount)}.` : "",
    realBasis ? r.nominal : "",
  ]
    .filter(Boolean)
    .join(" ");

  const tile = (kind: "twr" | "mwr") => {
    const figure = periodReturnTile(period, kind, format, t);
    const name = kind === "twr" ? r.twr : r.mwr;
    const label = period.annualized
      ? kind === "twr"
        ? r.twrAnnual
        : r.mwrAnnual
      : name;
    return (
      <StatTile
        label={label}
        hint={{ name, label: [figure.sub, extra].filter(Boolean).join(" ") }}
        value={figure.value}
        valueClass={signClass(figure.sign)}
      />
    );
  };

  return (
    <div className="grid min-w-0 max-w-140 flex-[1_1_420px] grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-8">
      <StatTile
        label={s.cost.label}
        hint={{ name: s.cost.label, label: s.cost.sub }}
        value={format.formatMoney(openCost)}
      />
      {tile("twr")}
      {tile("mwr")}
    </div>
  );
}
