import type { CurrencyExposure } from "~/core/projections";
import { DASH, useCopy, useFormat } from "~/lib";

import { categoryFill } from "../charts/palette";
import { Icon } from "../ui/icons";
import { Section } from "../ui/Section";
import { StatTile } from "../ui/StatTile";
import { TABLE_NUM, TABLE_ROW, TABLE_SCROLL } from "../ui/table";

export function CurrencyPanel({
  exposure,
  hedgedCount,
}: {
  exposure: CurrencyExposure;
  hedgedCount: number;
}) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.currency;

  if (exposure.buckets.length === 0) {
    return <p className="py-10 text-[14px] text-muted">{copy.empty}</p>;
  }

  const share = (value: string): string =>
    Number(exposure.total) === 0
      ? "0"
      : String(Number(value) / Number(exposure.total));

  return (
    <>
      <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-x-10 gap-y-8">
        <StatTile
          tone="raised"
          size="lg"
          label={copy.stats.foreign}
          value={formatPercent(share(exposure.foreign), 1)}
          sub={formatMoney(exposure.foreign)}
        />
        <StatTile
          tone="raised"
          size="lg"
          label={copy.stats.base}
          value={formatPercent(share(exposure.base), 1)}
          sub={formatMoney(exposure.base)}
        />
        <StatTile
          tone="raised"
          size="lg"
          label={copy.stats.unresolved}
          value={formatPercent(share(exposure.unresolved), 1)}
          sub={formatMoney(exposure.unresolved)}
        />
      </section>

      <Section title={copy.title} label={copy.title}>
        <p className="text-[13px] leading-relaxed text-muted">{copy.intro}</p>

        <div aria-hidden className="flex h-16 gap-1.5">
          {exposure.buckets.map((bucket, index) => {
            const fill =
              bucket.currency === null
                ? { color: "var(--color-dn-4)", hatched: true }
                : categoryFill(index);
            return (
              <span
                key={bucket.currency ?? "unresolved"}
                className={`min-w-1.5 rounded-2xl ${fill.hatched ? "hatch ring-1 ring-inset ring-muted" : ""}`}
                style={{
                  flexGrow: Math.max(Number(bucket.weight ?? 0), 0),
                  backgroundColor: fill.color,
                }}
              />
            );
          })}
        </div>

        <div className={TABLE_SCROLL}>
          <ul className="min-w-[400px]">
            {exposure.buckets.map((bucket) => (
              <li
                key={bucket.currency ?? "unresolved"}
                className={`${TABLE_ROW} grid-cols-[minmax(128px,1fr)_120px_88px]`}
              >
                <span
                  className={`truncate ${bucket.currency === null ? "text-muted" : "font-mono text-text"}`}
                >
                  {bucket.currency ?? copy.unresolvedLabel}
                </span>
                <span className={`${TABLE_NUM} text-muted`}>
                  {formatMoney(bucket.value)}
                </span>
                <span className={`${TABLE_NUM}`}>
                  {bucket.weight === null
                    ? DASH
                    : formatPercent(bucket.weight, 2, { floorNonZero: true })}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {hedgedCount > 0 && (
          <p className="text-[12px] leading-relaxed text-muted">
            {copy.hedged(hedgedCount)}
          </p>
        )}

        {Number(exposure.unresolved) !== 0 && (
          <details className="group border-t border-border-subtle pt-4">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[13px] text-body [&::-webkit-details-marker]:hidden">
              <Icon.chevronDown
                size={14}
                className="-rotate-90 transition-transform group-open:rotate-0"
              />
              {copy.unresolvedTitle}
            </summary>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              {copy.unresolvedBody}
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              {copy.unresolvedFix}
            </p>
          </details>
        )}
      </Section>
    </>
  );
}
