import { usePlotArea, useXAxisScale, useYAxisScale } from "recharts";

import { SERIES } from "./chart-style";
import type { ChartMark } from "./extremes";
import { MARK_FONT_SIZE, placeMarks } from "./mark-layout";

export const ACTIVE_DOT = {
  r: 3.5,
  fill: SERIES.main,
  stroke: "none",
} as const;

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

  const placed = placeMarks(
    marks.flatMap((mark) => {
      const cx = x(mark.t);
      const cy = y(mark.value);
      return cx === undefined || cy === undefined
        ? []
        : [{ kind: mark.kind, cx, cy, text: label(mark) }];
    }),
    area,
  );

  return (
    <g className="pointer-events-none">
      {placed.map(
        (mark) =>
          mark.label && (
            <text
              key={mark.kind}
              x={mark.label.x}
              y={mark.label.y}
              textAnchor={mark.label.anchor}
              fill="var(--color-muted)"
              stroke="var(--color-bg)"
              strokeWidth={3.5}
              strokeLinejoin="round"
              paintOrder="stroke"
              fontSize={MARK_FONT_SIZE}
              fontFamily="var(--font-mono)"
            >
              {mark.label.text}
            </text>
          ),
      )}
      {placed.map((mark) => (
        <circle
          key={mark.kind}
          cx={mark.cx}
          cy={mark.cy}
          r={ACTIVE_DOT.r}
          fill={ACTIVE_DOT.fill}
        />
      ))}
    </g>
  );
}
