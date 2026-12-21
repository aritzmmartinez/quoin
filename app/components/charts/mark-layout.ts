import type { ChartMark } from "./extremes";

export interface PlotArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlacedMark {
  kind: ChartMark["kind"];
  cx: number;
  cy: number;
  label: { text: string; x: number; y: number; anchor: Anchor } | null;
}

type Anchor = "start" | "middle" | "end";

export const MARK_FONT_SIZE = 11;
const EDGE = 0.15;
const ABOVE = -10;
const BELOW = 18;
const GAP = 6;
// ponytail: monospace advance estimated at 0.6em; measure with getBBox if a proportional face ever draws marks
const ADVANCE = MARK_FONT_SIZE * 0.6;
const ASCENT = MARK_FONT_SIZE * 0.8;
const DESCENT = MARK_FONT_SIZE * 0.25;

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function boxOf(text: string, x: number, y: number, anchor: Anchor): Box {
  const width = text.length * ADVANCE;
  const left =
    anchor === "end" ? x - width : anchor === "middle" ? x - width / 2 : x;
  return { left, right: left + width, top: y - ASCENT, bottom: y + DESCENT };
}

function overlaps(a: Box, b: Box): boolean {
  return (
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  );
}

/**
 * Where each mark's label goes. The max sits above its point and the min below
 * it; the last value sits above unless that covers another label, then below
 * if that covers nothing and stays inside the plot, and otherwise draws its
 * dot with no label.
 */
export function placeMarks(
  marks: readonly {
    kind: ChartMark["kind"];
    cx: number;
    cy: number;
    text: string;
  }[],
  area: PlotArea,
): PlacedMark[] {
  const taken: Box[] = [];
  const order = [...marks].sort(
    (a, b) => Number(a.kind === "last") - Number(b.kind === "last"),
  );

  return order.map(({ text, ...mark }): PlacedMark => {
    const at = area.width === 0 ? 0.5 : (mark.cx - area.x) / area.width;
    const anchor: Anchor =
      at > 1 - EDGE ? "end" : at < EDGE ? "start" : "middle";
    const x =
      mark.cx + (anchor === "end" ? -GAP : anchor === "start" ? GAP : 0);

    const offsets =
      mark.kind === "min"
        ? [BELOW]
        : mark.kind === "max"
          ? [ABOVE]
          : [ABOVE, BELOW];
    for (const dy of offsets) {
      const y = mark.cy + dy;
      const box = boxOf(text, x, y, anchor);
      const free = mark.kind !== "last" || !taken.some((t) => overlaps(t, box));
      const inside = mark.kind !== "last" || box.bottom <= area.y + area.height;
      if (free && inside) {
        taken.push(box);
        return { ...mark, label: { text, x, y, anchor } };
      }
    }
    return { ...mark, label: null };
  });
}
