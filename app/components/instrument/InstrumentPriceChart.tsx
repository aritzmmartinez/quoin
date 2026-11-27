import { type ReactNode, useMemo, useState } from "react";
import {
  ComposedChart,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { type Range, rangedSeries, useCopy, useFormat, useZones } from "~/lib";

import { AXIS, CHART_AREA, CURSOR, SERIES } from "../charts/chart-style";
import { ChartLegend } from "../charts/ChartLegend";
import { ChartTooltipCard } from "../charts/ChartTooltipCard";
import { extremesOf } from "../charts/extremes";
import { startsYear, timeTicks } from "../charts/time-ticks";
import { useHydrated } from "../charts/use-hydrated";
import { ChartSkeleton } from "../ui/ChartSkeleton";
import { RangeSelector } from "../ui/RangeSelector";
import { Section } from "../ui/Section";
import type { PriceChartPoint } from "./price-chart-data";
import { sinceFirstTrade } from "./since-first-trade";

const HEIGHT = 280;

export function InstrumentPriceChart({
  data,
  unrated = false,
  className = "",
  switcher,
}: {
  data: PriceChartPoint[];
  unrated?: boolean;
  className?: string;
  switcher?: ReactNode;
}) {
  const { formatMoney, formatPrice, formatInstant, formatTimeTick } =
    useFormat();
  const { displayZone } = useZones();
  const axisEur = (v: number) =>
    Math.abs(v) >= 1 ? formatMoney(String(v), 0) : formatPrice(String(v));
  const hydrated = useHydrated();
  const [range, setRange] = useState<Range>("all");

  const t = useCopy();
  const c = t.instrument.priceChart;
  const series = rangedSeries(
    range === "all" ? sinceFirstTrade(data) : data,
    range,
    1,
  );
  const hasPrice = data.some((d) => d.price !== null);
  const points = useMemo(
    () => (series.kind === "ready" ? series.points : []),
    [series],
  );
  const { unit, ticks } = timeTicks(
    points[0]?.t ?? 0,
    points[points.length - 1]?.t ?? 0,
    displayZone,
  );
  const extremes = useMemo(
    () =>
      extremesOf(
        points.filter((p) => p.price !== null),
        (p) => p.price ?? Number.NaN,
      ),
    [points],
  );
  const lastAvgCost = [...points]
    .reverse()
    .find((p) => p.avgCost !== null)?.avgCost;

  const mark = (label: string, position: "top" | "bottom") => ({
    value: label,
    position,
    fill: "var(--color-muted)",
    fontSize: 11,
    fontFamily: "var(--font-mono)",
  });

  function Card({ active, payload, label }: TooltipContentProps) {
    const point = payload?.[0]?.payload as PriceChartPoint | undefined;
    if (!active || !point || typeof label !== "number") return null;
    const trade = point.buy ?? point.sell;
    return (
      <ChartTooltipCard title={formatInstant(label)}>
        {point.price !== null && (
          <span className="font-mono text-[15px]">
            {formatPrice(String(point.price))}
          </span>
        )}
        {trade !== null && (
          <span className="font-mono text-[12px]">
            {point.buy !== null ? c.buy : c.sell} {formatPrice(String(trade))}
          </span>
        )}
        {point.avgCost !== null && (
          <span className="font-mono text-[11px] text-muted">
            {c.avgCost} {formatPrice(String(point.avgCost))}
          </span>
        )}
      </ChartTooltipCard>
    );
  }

  return (
    <Section label={c.title} className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {switcher ?? (
          <h2 className="text-[18px] font-medium tracking-tight">{c.title}</h2>
        )}
        <RangeSelector value={range} onChange={setRange} />
      </div>
      {!hasPrice && (
        <p className="text-[12px] text-muted">
          {unrated ? t.fx.noClosesInBase : c.noPrice}
        </p>
      )}
      <div className={`${CHART_AREA} relative`}>
        {lastAvgCost != null && (
          <span className="absolute left-4 top-3 font-mono text-[11px] text-muted">
            {c.avgCostAt(formatPrice(String(lastAvgCost)))}
          </span>
        )}
        {series.kind === "empty" ? (
          <p className="py-24 text-center text-[13px] text-muted">{c.empty}</p>
        ) : series.kind === "outOfRange" ? (
          <p className="py-24 text-center text-[13px] text-muted">
            {t.range.empty}
          </p>
        ) : !hydrated ? (
          <ChartSkeleton height={HEIGHT} />
        ) : (
          <ResponsiveContainer width="100%" height={HEIGHT}>
            <ComposedChart
              data={series.points}
              margin={{ top: 24, right: 12, bottom: 0, left: 4 }}
            >
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                ticks={ticks}
                tickFormatter={(tick: number, index: number) =>
                  formatTimeTick(
                    tick,
                    unit,
                    index === 0 || startsYear(tick, displayZone),
                  )
                }
                minTickGap={32}
                padding={{ left: 8 }}
                {...AXIS}
                tickMargin={10}
              />
              <YAxis
                tickFormatter={axisEur}
                {...AXIS}
                width={68}
                tickCount={4}
                domain={["auto", "auto"]}
              />
              <Tooltip cursor={CURSOR} content={Card} />
              <Line
                name={c.price}
                dataKey="price"
                type="monotone"
                stroke={SERIES.main}
                strokeWidth={1.5}
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
              <Line
                name={c.avgCost}
                dataKey="avgCost"
                type="stepAfter"
                stroke={SERIES.second}
                strokeWidth={1.5}
                strokeDasharray={SERIES.dash}
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
              <Scatter
                name={c.buy}
                dataKey="buy"
                fill={SERIES.main}
                stroke="var(--color-bg)"
                strokeWidth={1.5}
                isAnimationActive={false}
              />
              <Scatter
                name={c.sell}
                dataKey="sell"
                fill="var(--color-bg)"
                stroke={SERIES.main}
                strokeWidth={1.5}
                isAnimationActive={false}
              />
              {extremes && (
                <>
                  <ReferenceDot
                    x={extremes.max.t}
                    y={extremes.max.value}
                    r={0}
                    label={mark(
                      t.chart.max(formatPrice(String(extremes.max.value))),
                      "top",
                    )}
                  />
                  <ReferenceDot
                    x={extremes.min.t}
                    y={extremes.min.value}
                    r={0}
                    label={mark(
                      t.chart.min(formatPrice(String(extremes.min.value))),
                      "bottom",
                    )}
                  />
                </>
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
      <ChartLegend
        items={[
          { label: c.price, mark: "line", color: SERIES.main },
          { label: c.buy, mark: "dot", color: SERIES.main },
          { label: c.sell, mark: "ring", color: SERIES.main },
          { label: c.avgCost, mark: "dash", color: SERIES.second },
        ]}
      />
    </Section>
  );
}
