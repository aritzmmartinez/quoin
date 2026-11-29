import { useMemo, useState } from "react";
import {
  Area,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { useCopy, useFormat, useZones } from "~/lib";

import { ChartSkeleton } from "../ui/ChartSkeleton";
import { AXIS, CURSOR, SERIES } from "./chart-style";
import { ACTIVE_DOT, ChartMarks } from "./MarksChart";
import { ChartTooltipCard } from "./ChartTooltipCard";
import { type ChartMark, marksOf } from "./extremes";
import { startsYear, timeTicks } from "./time-ticks";
import { useHydrated } from "./use-hydrated";

export interface InvestedVsValueDatum {
  t: number;
  invested: number;
  value: number;
}

let gradientSeq = 0;

export function InvestedVsValueChart({
  data,
  labels,
  height = 240,
}: {
  data: readonly InvestedVsValueDatum[];
  labels: { value: string; invested: string };
  height?: number;
}) {
  const t = useCopy();
  const { formatMoney, formatInstant, formatTimeTick } = useFormat();
  const { displayZone } = useZones();
  const axisEur = (v: number) => formatMoney(String(v), 0);
  const hydrated = useHydrated();

  const [gradientId] = useState(() => `ivvValueFill-${(gradientSeq += 1)}`);

  const { unit, ticks } = useMemo(
    () =>
      timeTicks(data[0]?.t ?? 0, data[data.length - 1]?.t ?? 0, displayZone),
    [data, displayZone],
  );
  const marks = useMemo(() => marksOf(data, (d) => d.value), [data]);

  if (!hydrated) return <ChartSkeleton height={height} />;

  const markLabel = (mark: ChartMark) => {
    const amount = formatMoney(String(mark.value), 0);
    return mark.kind === "last" ? amount : t.chart[mark.kind](amount);
  };

  function Card({ active, payload, label }: TooltipContentProps) {
    const point = payload?.[0]?.payload as InvestedVsValueDatum | undefined;
    if (!active || !point || typeof label !== "number") return null;
    return (
      <ChartTooltipCard title={formatInstant(label)}>
        <span className="font-mono text-[15px]">
          {formatMoney(String(point.value))}
        </span>
        <span className="font-mono text-[11px] text-muted">
          {labels.invested} {formatMoney(String(point.invested))}
        </span>
      </ChartTooltipCard>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart
        data={[...data]}
        margin={{ top: 18, right: 12, bottom: 0, left: 4 }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SERIES.main} stopOpacity={0.22} />
            <stop offset="100%" stopColor={SERIES.main} stopOpacity={0} />
          </linearGradient>
        </defs>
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
          {...AXIS}
          tickMargin={10}
          minTickGap={32}
        />
        <YAxis
          tickFormatter={axisEur}
          {...AXIS}
          width={68}
          tickCount={4}
          tickMargin={6}
          domain={["auto", "auto"]}
          padding={{ top: 12, bottom: 24 }}
        />
        <Tooltip cursor={CURSOR} content={Card} />
        <Area
          name={labels.value}
          dataKey="value"
          type="linear"
          stroke={SERIES.main}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          activeDot={ACTIVE_DOT}
          isAnimationActive={false}
        />
        <Line
          name={labels.invested}
          dataKey="invested"
          type="stepAfter"
          stroke={SERIES.second}
          strokeWidth={1.5}
          strokeDasharray={SERIES.dash}
          dot={false}
          activeDot={false}
          isAnimationActive={false}
        />
        <ChartMarks marks={marks} label={markLabel} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
