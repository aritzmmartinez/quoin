import { usePlotArea, useXAxisScale, useYAxisScale } from "recharts";

import { SERIES } from "./chart-style";
import type { ChartMark } from "./extremes";

export const ACTIVE_DOT = {
  r: 3.5,
  fill: SERIES.main,
  stroke: "none",
} as const;

const EDGE = 0.15;

export function ChartMarks({
  marks,
  label,
}: {
  marks: readonly ChartMark[];
  label: (mark: ChartMark) => string;
}) {
  const x = useXAxisScale();
  const y = useYAxisScale();
  const area = usePlotArea();
  if (!x || !y || !area) return null;

  return (
    <g className="pointer-events-none">
      {marks.map((mark) => {
        const cx = x(mark.t);
        const cy = y(mark.value);
        if (cx === undefined || cy === undefined) return null;

        const at = area.width === 0 ? 0.5 : (cx - area.x) / area.width;
        const side = at > 1 - EDGE ? "end" : at < EDGE ? "start" : "middle";
        const below = mark.kind === "min";
        const dx = side === "end" ? 4 : side === "start" ? -4 : 0;
        const dy = below ? 18 : -10;

        return (
          <g key={mark.kind}>
            <circle cx={cx} cy={cy} r={ACTIVE_DOT.r} fill={ACTIVE_DOT.fill} />
            <text
              x={cx + dx}
              y={cy + dy}
              textAnchor={side}
              fill="var(--color-muted)"
              fontSize={11}
              fontFamily="var(--font-mono)"
            >
              {label(mark)}
            </text>
          </g>
        );
      })}
    </g>
  );
}
