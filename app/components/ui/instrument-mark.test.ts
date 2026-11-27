import { describe, expect, it } from "vitest";

import { instrumentMark } from "./instrument-mark";

describe("instrumentMark", () => {
  it("draws a stock as a circle with its initial", () => {
    expect(
      instrumentMark({ type: "STOCK", exposureKind: null, name: "test corp" }),
    ).toEqual({ shape: "circle", initial: "T" });
  });

  it("takes the first character whole, not half a surrogate pair", () => {
    expect(
      instrumentMark({ type: "STOCK", exposureKind: null, name: " 𝔸lpha" }),
    ).toEqual({ shape: "circle", initial: "𝔸" });
  });

  it("falls back to a question mark for a stock with no name", () => {
    expect(
      instrumentMark({ type: "STOCK", exposureKind: null, name: "  " }),
    ).toEqual({ shape: "circle", initial: "?" });
  });

  it("draws any crypto as a coin, whatever its category", () => {
    expect(
      instrumentMark({ type: "CRYPTO", exposureKind: "COMMODITY", name: "X" }),
    ).toEqual({ shape: "coin" });
  });

  it.each([
    ["EQUITY_FUND", "equityFund"],
    ["BOND_FUND", "bondFund"],
    ["COMMODITY", "commodityFund"],
    ["CRYPTO", "crypto"],
    ["COMPANY", "fund"],
  ] as const)("draws a fund set to %s as a %s tile", (kind, glyph) => {
    expect(
      instrumentMark({ type: "ETF", exposureKind: kind, name: "Test Fund" }),
    ).toEqual({ shape: "tile", glyph });
  });

  it("draws an unclassified fund as the generic tile", () => {
    expect(
      instrumentMark({ type: "ETF", exposureKind: null, name: "Test Fund" }),
    ).toEqual({ shape: "tile", glyph: "fund" });
  });

  it("follows the category derived from the type when none is set", () => {
    expect(
      instrumentMark({ type: "COMMODITY", exposureKind: null, name: "Test" }),
    ).toEqual({ shape: "tile", glyph: "commodityFund" });
  });
});
