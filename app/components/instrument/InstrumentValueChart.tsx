import { type ReactNode, useState } from "react";

import { type Range, rangedSeries, useCopy } from "~/lib";

import { CHART_AREA, SERIES } from "../charts/chart-style";
import { ChartLegend } from "../charts/ChartLegend";
import {
  InvestedVsValueChart,
  type InvestedVsValueDatum,
} from "../charts/InvestedVsValueChart";
import { RangeSelector } from "../ui/RangeSelector";
import { Section } from "../ui/Section";

export type { InvestedVsValueDatum };

export function InstrumentValueChart({
  data,
  className = "",
  switcher,
}: {
  data: InvestedVsValueDatum[];
  className?: string;
  switcher?: ReactNode;
}) {
  const t = useCopy();
  const [range, setRange] = useState<Range>("all");
  const c = t.instrument.ivvChart;
  const series = rangedSeries(data, range, 2);

  return (
    <Section label={c.title} className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          {switcher ?? (
            <h2 className="text-[18px] font-medium tracking-tight">
              {c.title}
            </h2>
          )}
          <ChartLegend
            items={[
              { label: c.value, mark: "line", color: SERIES.main },
              { label: c.invested, mark: "dash", color: SERIES.second },
            ]}
          />
        </div>
        <RangeSelector value={range} onChange={setRange} />
      </div>
      <div className={CHART_AREA}>
        {series.kind === "empty" ? (
          <p className="py-24 text-center text-[13px] text-muted">
            {c.building}
          </p>
        ) : series.kind === "outOfRange" ? (
          <p className="py-24 text-center text-[13px] text-muted">
            {t.range.empty}
          </p>
        ) : (
          <InvestedVsValueChart
            data={series.points}
            labels={{ value: c.value, invested: c.invested }}
          />
        )}
      </div>
    </Section>
  );
}
