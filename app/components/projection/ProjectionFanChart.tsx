import {
  Area,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import type { ProjectionBand } from "~/core/projections";
import { useCopy, useFormat } from "~/lib";

import { AXIS, CHART_AREA, CURSOR, SERIES } from "../charts/chart-style";
import { ACTIVE_DOT, ChartMarks } from "../charts/MarksChart";
import { ChartLegend } from "../charts/ChartLegend";
import { ChartTooltipCard } from "../charts/ChartTooltipCard";
import { useHydrated } from "../charts/use-hydrated";
import { ChartSkeleton } from "../ui/ChartSkeleton";

interface FanDatum {
  month: number;
  range: [number, number];
  p50: number;
  contributed: number;
}

export function ProjectionFanChart({
  bands,
  contribution,
  goal,
  startYear,
  height = 280,
}: {
  bands: readonly ProjectionBand[];
  contribution: string;
  goal: string | null;
  startYear: number;
  height?: number;
}) {
  const t = useCopy();
  const copy = t.projection.chart;
  const { formatMoney } = useFormat();
  const hydrated = useHydrated();

  const start = Number(bands[0]?.p50 ?? 0);
  const monthly = Number(contribution);
  const data: FanDatum[] = bands.map((band) => ({
    month: band.month,
    range: [Number(band.p10), Number(band.p90)],
    p50: Number(band.p50),
    contributed: start + monthly * band.month,
  }));
  const last = bands.at(-1);
  const horizon = last?.month ?? 0;
  const step =
    horizon > 240 ? 120 : horizon > 120 ? 60 : horizon > 36 ? 24 : 12;
  const ticks: number[] = [];
  for (let m = 0; m <= horizon; m += step) ticks.push(m);

  const eur = (v: number) => formatMoney(String(Math.round(v)), 0);
  const yearOf = (month: number) => String(startYear + Math.round(month / 12));

  function Card({ active, payload }: TooltipContentProps) {
    const point = payload?.[0]?.payload as FanDatum | undefined;
    if (!active || !point) return null;
    return (
      <ChartTooltipCard title={yearOf(point.month)}>
        <span className="font-mono text-[15px]">{eur(point.p50)}</span>
        <span className="font-mono text-[11px] text-muted">
          {copy.band} {eur(point.range[0])} – {eur(point.range[1])}
        </span>
        <span className="font-mono text-[11px] text-muted">
          {copy.contributed} {eur(point.contributed)}
        </span>
      </ChartTooltipCard>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        role="img"
        aria-label={
          last
            ? copy.label(
                formatMoney(last.p10, 0),
                formatMoney(last.p50, 0),
                formatMoney(last.p90, 0),
              )
            : undefined
        }
        className={CHART_AREA}
      >
        {hydrated ? (
          <ResponsiveContainer width="100%" height={height}>
            <ComposedChart
              data={data}
              margin={{ top: 8, right: 12, bottom: 0, left: 4 }}
            >
              <XAxis
                dataKey="month"
                type="number"
                domain={[0, horizon]}
                ticks={ticks}
                tickFormatter={yearOf}
                {...AXIS}
                tickMargin={10}
              />
              <YAxis
                tickFormatter={eur}
                {...AXIS}
                width={76}
                tickCount={4}
                tickMargin={6}
                padding={{ bottom: 8 }}
              />
              <Tooltip cursor={CURSOR} content={Card} />
              <Area
                dataKey="range"
                type="monotone"
                stroke="none"
                fill={SERIES.main}
                fillOpacity={0.12}
                isAnimationActive={false}
                activeDot={false}
              />
              <Line
                dataKey="contributed"
                type="linear"
                stroke={SERIES.second}
                strokeWidth={1.5}
                strokeDasharray={SERIES.dash}
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
              <Line
                dataKey="p50"
                type="monotone"
                stroke={SERIES.main}
                strokeWidth={2}
                dot={false}
                activeDot={ACTIVE_DOT}
                isAnimationActive={false}
              />
              {last && (
                <ChartMarks
                  marks={[
                    { kind: "last", t: last.month, value: Number(last.p50) },
                  ]}
                  label={(mark) => eur(mark.value)}
                />
              )}
              {goal !== null && (
                <ReferenceLine
                  y={Number(goal)}
                  stroke="var(--color-muted)"
                  strokeDasharray="2 4"
                  label={{
                    value: copy.goal(formatMoney(goal, 0)),
                    position: "insideTopLeft",
                    fill: "var(--color-muted)",
                    fontSize: 11,
                    fontFamily: "var(--font-mono)",
                  }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <ChartSkeleton height={height} />
        )}
      </div>
      <ChartLegend
        items={[
          { label: copy.median, mark: "line" },
          { label: copy.band, mark: "band" },
          { label: copy.contributed, mark: "dash", color: "var(--color-dn-4)" },
        ]}
      />
    </div>
  );
}
