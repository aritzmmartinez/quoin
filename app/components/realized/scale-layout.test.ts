import { describe, expect, it } from "vitest";

import { scaleLayout } from "./scale-layout";

const BIZKAIA_2025 = [
  { from: "0", to: "2500", rate: "0.20" },
  { from: "2500", to: "10000", rate: "0.21" },
  { from: "10000", to: "15000", rate: "0.22" },
  { from: "15000", to: "30000", rate: "0.23" },
  { from: "30000", to: null, rate: "0.25" },
];

const COMUN = [
  { from: "0", to: "6000", rate: "0.19" },
  { from: "6000", to: "50000", rate: "0.21" },
  { from: "50000", to: "200000", rate: "0.23" },
  { from: "200000", to: "300000", rate: "0.27" },
  { from: "300000", to: null, rate: "0.30" },
];

describe("scaleLayout", () => {
  it("draws closed brackets in proportion to their euros", () => {
    // median of 2500, 7500, 5000, 15000 is 6250: cap 12500, so 15000 is cut
    const layout = scaleLayout(BIZKAIA_2025, "0");
    const [a, b, c] = layout;
    expect(a?.width).toBeCloseTo(((b?.width ?? 0) * 2500) / 7500);
    expect(c?.width).toBeCloseTo(((b?.width ?? 0) * 5000) / 7500);
    expect(layout.map((s) => s.broken)).toEqual([
      false,
      false,
      false,
      true,
      true,
    ]);
    expect(layout.reduce((sum, s) => sum + s.width, 0)).toBeCloseTo(1);
  });

  it("cuts a huge bracket so the small ones stay visible", () => {
    const layout = scaleLayout(COMUN, "0");
    // median of 6000, 44000, 150000, 100000 is 72000: cap 144000
    expect(layout[2]?.broken).toBe(true);
    expect(layout[3]?.broken).toBe(false);
    expect((layout[2]?.width ?? 0) / (layout[3]?.width ?? 1)).toBeCloseTo(1.44);
  });

  it("fills every bracket below the base and part of the one it reaches", () => {
    const layout = scaleLayout(BIZKAIA_2025, "6250");
    expect(layout.map((s) => s.fill)).toEqual([1, 0.5, 0, 0, 0]);
  });

  it("fills nothing for no base or a negative one", () => {
    expect(scaleLayout(BIZKAIA_2025, "0").every((s) => s.fill === 0)).toBe(
      true,
    );
    expect(
      scaleLayout(BIZKAIA_2025, "-120.50").every((s) => s.fill === 0),
    ).toBe(true);
  });

  it("reads a cut bracket's fill against its real euros", () => {
    const layout = scaleLayout(COMUN, "125000");
    expect(layout[2]?.fill).toBeCloseTo(0.5);
  });

  it("fills the open bracket against the cap, never past it", () => {
    const layout = scaleLayout(BIZKAIA_2025, "36250");
    expect(layout[4]?.fill).toBeCloseTo(0.5);
    expect(scaleLayout(BIZKAIA_2025, "9000000")[4]?.fill).toBe(1);
  });
});
