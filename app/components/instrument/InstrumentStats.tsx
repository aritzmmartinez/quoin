import type { PeriodReturns } from "~/core/projections";
import { useCopy, useFormat } from "~/lib";

import { InfoHint } from "../ui/Hint";
import { Section } from "../ui/Section";
import { periodReturnTile, signClass } from "../ui/signed";

export interface InstrumentKpis {
  period: PeriodReturns;
  openCost: string;
  totalInvested: string;
  buyCount: number;
  avgBuyAmount: string;
}

function Row({
  label,
  sub,
  value,
  valueClass = "",
}: {
  label: string;
  sub: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-border-subtle py-2 first:border-t-0 first:pt-0">
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="text-[14px] text-body">{label}</span>
        <InfoHint size={18} name={label} label={sub} />
      </span>
      <span className={`shrink-0 font-mono text-[14px] ${valueClass}`}>
        {value}
      </span>
    </div>
  );
}

export function InstrumentStats({
  kpis,
  title,
  className = "",
}: {
  kpis: InstrumentKpis;
  title?: string;
  className?: string;
}) {
  const format = useFormat();
  const { formatMoney } = format;
  const t = useCopy();
  const k = t.instrument.kpis;
  const twr = periodReturnTile(kpis.period, "twr", format, t);
  const mwr = periodReturnTile(kpis.period, "mwr", format, t);
  return (
    <Section title={title} label={title} className={`gap-1 ${className}`}>
      <Row
        label={k.openCost.label}
        sub={k.openCost.sub}
        value={formatMoney(kpis.openCost)}
      />
      <Row
        label={k.totalInvested.label}
        sub={k.totalInvested.sub}
        value={formatMoney(kpis.totalInvested)}
      />
      <Row
        label={k.twr}
        sub={twr.sub}
        value={twr.value}
        valueClass={signClass(twr.sign)}
      />
      <Row
        label={k.mwr}
        sub={mwr.sub}
        value={mwr.value}
        valueClass={signClass(mwr.sign)}
      />
      <Row
        label={k.buyCount.label}
        sub={k.buyCount.sub}
        value={String(kpis.buyCount)}
      />
      <Row
        label={k.avgBuyAmount.label}
        sub={k.avgBuyAmount.sub}
        value={formatMoney(kpis.avgBuyAmount)}
      />
    </Section>
  );
}
