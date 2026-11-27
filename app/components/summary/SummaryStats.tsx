import { useCopy, useFormat } from "~/lib";

import { signClass } from "../ui/signed";
import { StatTile } from "../ui/StatTile";

export interface SummaryStatsProps {
  openCost: string;
  totalContributed: string;
  unpricedCount: number;
  unpricedCost: string;
  unrealizedPnL: string;
  realizedPnL: string;
  positionCount: number;
  realReference?: string | null;
}

export function SummaryStats({
  openCost,
  totalContributed,
  unpricedCount,
  unpricedCost,
  unrealizedPnL,
  realizedPnL,
  positionCount,
  realReference = null,
}: SummaryStatsProps) {
  const { formatMoney, formatSignedMoney, formatPeriod } = useFormat();
  const t = useCopy();
  const s = t.summary.stats;
  return (
    <>
      <StatTile
        label={s.cost.label}
        sub={s.cost.sub}
        value={formatMoney(openCost)}
      />
      <StatTile
        label={s.unrealized.label}
        sub={
          unpricedCount > 0
            ? s.unrealized.subUnpriced(unpricedCount, formatMoney(unpricedCost))
            : s.unrealized.sub
        }
        value={formatSignedMoney(unrealizedPnL).text}
        valueClass={signClass(unrealizedPnL)}
      />
      <StatTile
        label={s.realized.label}
        sub={
          realReference
            ? s.realized.subReal(formatPeriod(realReference))
            : s.realized.sub
        }
        value={formatSignedMoney(realizedPnL).text}
        valueClass={signClass(realizedPnL)}
        to="/realized?view=tax"
      />
      <StatTile
        label={s.invested.label}
        sub={
          realReference
            ? s.invested.subReal(formatPeriod(realReference))
            : s.invested.sub
        }
        value={formatMoney(totalContributed)}
      />
      <StatTile
        label={s.positions.label}
        sub={s.positions.sub}
        value={String(positionCount)}
      />
    </>
  );
}
