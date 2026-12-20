import { describe, expect, it } from "vitest";

import { marksOf } from "./extremes";
import { placeMarks } from "./mark-layout";

const AREA = { x: 0, y: 0, width: 600, height: 200 };

const mark = (
  kind: "max" | "min" | "last",
  cx: number,
  cy: number,
  text: string,
) => ({ kind, cx, cy, text });

const labelOf = (placed: ReturnType<typeof placeMarks>, kind: string) =>
  placed.find((p) => p.kind === kind)?.label ?? null;

describe("placeMarks", () => {
  it("puts the last value below its point when the max is one point before the end", () => {
    const placed = placeMarks(
      [
        mark("max", 590, 20, "high 9.812 €"),
        mark("min", 40, 180, "low 1.200 €"),
        mark("last", 600, 24, "9.748 €"),
      ],
      AREA,
    );
    expect(labelOf(placed, "max")?.y).toBe(10);
    expect(labelOf(placed, "last")?.y).toBe(42);
  });

  it("keeps the last value above its point when nothing is there", () => {
    const placed = placeMarks(
      [
        mark("max", 300, 20, "high 9.812 €"),
        mark("min", 40, 180, "low 1.200 €"),
        mark("last", 600, 100, "5.000 €"),
      ],
      AREA,
    );
    expect(labelOf(placed, "last")?.y).toBe(90);
  });

  it("draws no last mark when the max is the last point", () => {
    const series = [
      { t: 1, v: 3 },
      { t: 2, v: 1 },
      { t: 3, v: 9 },
    ];
    const marks = marksOf(series, (p) => p.v);
    expect(marks.map((m) => m.kind)).toEqual(["max", "min"]);
    const placed = placeMarks(
      marks.map((m) => mark(m.kind, m.t * 200, 200 - m.value * 20, m.kind)),
      AREA,
    );
    expect(placed.map((p) => p.kind).sort()).toEqual(["max", "min"]);
    expect(placed.every((p) => p.label !== null)).toBe(true);
  });

  it("drops the last label rather than cover the min's when both spots are taken", () => {
    const placed = placeMarks(
      [
        mark("max", 580, 140, "high 1.230 €"),
        mark("min", 596, 150, "low 1.200 €"),
        mark("last", 600, 146, "1.210 €"),
      ],
      AREA,
    );
    expect(labelOf(placed, "min")?.y).toBe(168);
    expect(labelOf(placed, "last")).toBeNull();
    expect(placed.find((p) => p.kind === "last")).toMatchObject({
      cx: 600,
      cy: 146,
    });
  });

  it("never pushes the last label out through the bottom of the plot", () => {
    const placed = placeMarks(
      [
        mark("max", 590, 190, "high 1.215 €"),
        mark("min", 40, 10, "low 1.000 €"),
        mark("last", 600, 194, "1.210 €"),
      ],
      AREA,
    );
    expect(labelOf(placed, "last")).toBeNull();
  });
});
