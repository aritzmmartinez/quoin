import { type Range, useCopy, useFormat } from "~/lib";

import { signClass, signedPercent } from "../ui/signed";

export interface SummaryHeroProps {
  totalValue: string;
  changeAbs: string | null;
  changePct: string | null;
  range: Range;
  unpricedCount: number;
  unpricedCost: string;
  hasPositions: boolean;
}

function tint(fraction: string | null): string {
  const n = Number(fraction ?? 0);
  return n > 0
    ? "bg-positive/12 text-positive"
    : n < 0
      ? "bg-negative/12 text-negative"
      : "bg-surface-2 text-body";
}

export function SummaryHero({
  totalValue,
  changeAbs,
  changePct,
  range,
  unpricedCount,
  unpricedCost,
  hasPositions,
}: SummaryHeroProps) {
  const { formatMoney, formatSignedMoney, formatPercent } = useFormat();
  const t = useCopy();
  const rangeLabels: Record<Range, string> = {
    "1m": t.range.m1,
    "6m": t.range.m6,
    "1y": t.range.y1,
    all: t.range.all,
  };
  const h = t.summary.hero;
  const rangeLabel =
    range === "all" ? h.allTimeLabel : h.rangeLabel(rangeLabels[range]);

  return (
    <section aria-label={h.label} className="flex flex-col gap-3">
      <span className="text-[13px] text-muted">{h.label}</span>
      <span className="font-mono text-[clamp(44px,7vw,72px)] font-extralight leading-none tracking-[-0.04em]">
        {hasPositions ? formatMoney(totalValue) : h.empty}
      </span>
      {changeAbs !== null && (
        <span className="flex flex-wrap items-center gap-2.5 text-[14px]">
          <span className={`font-mono ${signClass(changeAbs)}`}>
            {formatSignedMoney(changeAbs).text}
          </span>
          <span
            className={`inline-flex h-6 items-center rounded-full px-2.5 font-mono ${tint(changePct)}`}
          >
            {signedPercent(formatPercent, changePct)}
          </span>
          <span className="text-muted">{rangeLabel}</span>
        </span>
      )}
      {unpricedCount > 0 && (
        <span className="text-[12px] text-muted">
          {h.unpriced(unpricedCount, formatMoney(unpricedCost))}
        </span>
      )}
    </section>
  );
}
