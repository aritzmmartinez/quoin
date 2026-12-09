import { describe, expect, it } from "vitest";

import type { Instrument, PortfolioTarget } from "~/core/domain";

import { realWeights, toTargetRows, toTargetVersionRows } from "./target";

const instrument = (id: string, name: string): Instrument => ({
  id,
  name,
  type: "ETF",
  assetClass: null,
  quoteSymbol: null,
  exposureKind: null,
  exposureLeafId: null,
  thesis: "CORE",
});

const plan: PortfolioTarget = {
  id: "v1",
  name: "Savings plan",
  activeFrom: "2026-01-01",
  note: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  lines: [
    { instrumentId: "HELD", monthlyAmount: "300" },
    { instrumentId: "KNOWN_NOT_HELD", monthlyAmount: "75" },
    { instrumentId: "NEVER_BOUGHT", monthlyAmount: "125" },
  ],
};

const instruments = new Map([
  ["HELD", instrument("HELD", "World ETF")],
  ["KNOWN_NOT_HELD", instrument("KNOWN_NOT_HELD", "Sold-out ETF")],
]);

describe("toTargetRows", () => {
  it("keeps a line whose instrument has no position, with its full weight", () => {
    const rows = toTargetRows(plan, instruments, new Set(["HELD"]));

    expect(rows).toEqual([
      {
        instrumentId: "HELD",
        name: "World ETF",
        type: "ETF",
        exposureKind: null,
        monthlyAmount: "300",
        weight: "0.6",
        held: true,
        known: true,
      },
      {
        instrumentId: "KNOWN_NOT_HELD",
        name: "Sold-out ETF",
        type: "ETF",
        exposureKind: null,
        monthlyAmount: "75",
        weight: "0.15",
        held: false,
        known: true,
      },
      {
        instrumentId: "NEVER_BOUGHT",
        name: "NEVER_BOUGHT",
        type: null,
        exposureKind: null,
        monthlyAmount: "125",
        weight: "0.25",
        held: false,
        known: false,
      },
    ]);
  });

  it("treats everything as unheld when no positions are supplied", () => {
    expect(toTargetRows(plan, instruments).every((row) => !row.held)).toBe(
      true,
    );
  });

  it("returns no rows for an empty target", () => {
    expect(toTargetRows({ ...plan, lines: [] }, instruments)).toEqual([]);
  });
});

describe("toTargetVersionRows", () => {
  it("lists versions newest first and flags the active one", () => {
    const older: PortfolioTarget = {
      ...plan,
      id: "v0",
      activeFrom: "2025-06-01",
      lines: [{ instrumentId: "HELD", monthlyAmount: "250" }],
    };

    expect(toTargetVersionRows([older, plan], "v1")).toEqual([
      {
        id: "v1",
        lines: "HELD 300\nKNOWN_NOT_HELD 75\nNEVER_BOUGHT 125",
        name: "Savings plan",
        activeFrom: "2026-01-01",
        note: null,
        monthlyTotal: "500",
        lineCount: 3,
        isActive: true,
      },
      {
        id: "v0",
        lines: "HELD 250",
        name: "Savings plan",
        activeFrom: "2025-06-01",
        note: null,
        monthlyTotal: "250",
        lineCount: 1,
        isActive: false,
      },
    ]);
  });
});

describe("realWeights", () => {
  const line = (instrumentId: string, currentValue: string) => ({
    instrumentId,
    name: instrumentId,
    type: "ETF" as const,
    exposureKind: null,
    currentValue,
    targetWeight: "0.5",
  });

  it("weighs each line among the plan's and states the share outside it", () => {
    expect(
      realWeights({
        defaultContribution: "100",
        lines: [line("A", "600"), line("B", "200")],
        unpriced: ["C"],
        offPlan: [
          {
            instrumentId: "X",
            name: "X",
            type: "STOCK",
            exposureKind: null,
            value: "200",
          },
        ],
      }),
    ).toEqual({
      byId: { A: "0.750000", B: "0.250000" },
      offPlanShare: "0.200000",
      offPlanCount: 1,
    });
  });

  it("states no weight while nothing in the plan has a value", () => {
    expect(
      realWeights({
        defaultContribution: "100",
        lines: [line("A", "0")],
        unpriced: [],
        offPlan: [],
      }),
    ).toEqual({ byId: {}, offPlanShare: null, offPlanCount: 0 });
  });
});
