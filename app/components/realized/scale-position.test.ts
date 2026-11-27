import { describe, expect, it } from "vitest";

import { scalePosition } from "./scale-position";

const SCALE = [
  { from: "0", to: "2500", rate: "0.20" },
  { from: "2500", to: "10000", rate: "0.21" },
  { from: "10000", to: null, rate: "0.25" },
];

describe("scalePosition", () => {
  it("starts at zero for no base", () => {
    expect(scalePosition(SCALE, "0")).toBe(0);
    expect(scalePosition(SCALE, "-120.50")).toBe(0);
  });

  it("moves in proportion inside a closed bracket", () => {
    expect(scalePosition(SCALE, "1250")).toBeCloseTo(0.5 / 3);
    expect(scalePosition(SCALE, "6250")).toBeCloseTo(1.5 / 3);
  });

  it("puts a base on a bracket's upper edge at the end of that bracket", () => {
    expect(scalePosition(SCALE, "2500")).toBeCloseTo(1 / 3);
  });

  it("sits in the middle of the open last bracket", () => {
    expect(scalePosition(SCALE, "250000")).toBeCloseTo(2.5 / 3);
  });

  it("is zero for a scale with no brackets", () => {
    expect(scalePosition([], "1000")).toBe(0);
  });
});
