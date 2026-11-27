export interface Extreme {
  t: number;
  value: number;
}

export function extremesOf<T extends { t: number }>(
  points: readonly T[],
  value: (point: T) => number,
): { max: Extreme; min: Extreme } | null {
  let max: Extreme | null = null;
  let min: Extreme | null = null;
  for (const point of points) {
    const v = value(point);
    if (!Number.isFinite(v)) continue;
    if (max === null || v > max.value) max = { t: point.t, value: v };
    if (min === null || v < min.value) min = { t: point.t, value: v };
  }
  if (max === null || min === null || max.value === min.value) return null;
  return { max, min };
}
