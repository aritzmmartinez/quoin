export const AXIS = {
  stroke: "var(--color-muted)",
  fontSize: 11,
  fontFamily: "var(--font-mono)",
  tickLine: false,
  axisLine: false,
} as const;

export const CURSOR = {
  stroke: "var(--color-muted)",
  strokeWidth: 1,
  strokeDasharray: "3 4",
} as const;

export const SERIES = {
  main: "var(--color-dn-1)",
  second: "var(--color-dn-4)",
  dash: "5 5",
} as const;

/** The hatched area a chart is drawn on. */
export const CHART_AREA = "hatch rounded-chart px-2 pt-5";
