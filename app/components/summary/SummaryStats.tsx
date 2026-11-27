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
        hint={{ name: s.cost.label, label: s.cost.sub }}
        value={formatMoney(openCost)}
      />
      <StatTile
        label={s.unrealized.label}
        hint={{
          name: s.unrealized.label,
          label:
            unpricedCount > 0
              ? s.unrealized.subUnpriced(
                  unpricedCount,
                  formatMoney(unpricedCost),
                )
              : s.unrealized.sub,
        }}
        value={formatSignedMoney(unrealizedPnL).text}
        valueClass={signClass(unrealizedPnL)}
      />
      <StatTile
        label={s.realized.label}
        value={formatSignedMoney(realizedPnL).text}
        valueClass={signClass(realizedPnL)}
        to="/realized?view=tax"
      />
      <StatTile
        label={s.invested.label}
        hint={{
          name: s.invested.label,
          label: realReference
            ? s.invested.subReal(formatPeriod(realReference))
            : s.invested.sub,
        }}
        value={formatMoney(totalContributed)}
      />
      <StatTile
        label={s.positions.label}
        hint={{ name: s.positions.label, label: s.positions.sub }}
        value={String(positionCount)}
      />
    </>
  );
}
