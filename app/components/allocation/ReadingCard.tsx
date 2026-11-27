import { type Reading, useCopy, useFormat } from "~/lib";

import { Icon } from "../ui/icons";

export function ReadingCard({
  reading,
  threshold,
}: {
  reading: Reading | null;
  threshold: string;
}) {
  const { formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.allocation.reading;
  const pct = (v: string) => formatPercent(v, 2, { floorNonZero: true });

  return (
    <section
      aria-label={copy.title}
      className="flex flex-col gap-4 border-t border-border-subtle pt-6"
    >
      <div className="flex items-start gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 text-body">
          <Icon.info size={20} />
        </span>
        {reading === null ? (
          <p className="pt-2 text-[14px] text-muted">{copy.empty}</p>
        ) : (
          <div className="flex max-w-[80ch] flex-col gap-2 pt-1.5">
            <p className="text-[16px] leading-relaxed text-body">
              {copy.lead}
              <span className="text-text">{reading.name}</span>
              {copy.isA}
              <span className="font-mono text-text">{pct(reading.total)}</span>
              {Number(reading.direct) > 0 && Number(reading.via) > 0
                ? copy.breakdown(pct(reading.direct), pct(reading.via))
                : Number(reading.via) > 0
                  ? copy.allVia
                  : copy.allDirect}
              {reading.isOver && (
                <span className="text-negative">
                  {" "}
                  {copy.over(formatPercent(threshold, 0))}
                </span>
              )}
            </p>
            {Number(reading.via) > 0 && (
              <p className="text-[13px] leading-relaxed text-muted">
                {copy.viaNote}
              </p>
            )}
          </div>
        )}
      </div>
      {reading !== null && (
        <dl className="flex flex-wrap gap-x-10 gap-y-3 pl-14 text-[13px]">
          <Line label={copy.top3} value={formatPercent(reading.top3, 1)} />
          <Line label={copy.analysed} value={String(reading.leafCount)} />
          <Line label={copy.threshold} value={formatPercent(threshold, 0)} />
        </dl>
      )}
    </section>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 font-mono">{value}</dd>
    </div>
  );
}
