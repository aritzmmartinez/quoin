import { describe, expect, it } from "vitest";

import type { TradeEvent } from "../domain";

import Decimal from "decimal.js";

import {
  carryforwardPool,
  carryforwardPools,
  gainsNetOf,
} from "./carryforward";
import { computeTaxHistory, type TaxOptions } from "./tax-lots";

const MADRID = "Europe/Madrid";

let seq = 0;

function trade(
  type: "BUY" | "SELL",
  instrumentId: string,
  quantity: string,
  grossAmount: string,
  opts: { fees?: string; ts?: string } = {},
): TradeEvent {
  return {
    id: `evt-${seq++}`,
    ts: new Date(opts.ts ?? "2025-01-01"),
    type,
    instrumentId,
    quantity,
    price: "0",
    grossAmount,
    fees: opts.fees ?? "0",
    currency: "EUR",
    account: "test",
    source: "TEST",
  };
}

function yearRoundTrip(
  instrumentId: string,
  buyYear: number,
  saleYear: number,
  cost: string,
  proceeds: string,
): TradeEvent[] {
  return [
    trade("BUY", instrumentId, "10", cost, { ts: `${buyYear}-01-01` }),
    trade("SELL", instrumentId, "10", proceeds, { ts: `${saleYear}-06-01` }),
  ];
}

function listed(events: readonly TradeEvent[]): TaxOptions {
  return {
    territory: "bizkaia",
    zone: MADRID,
    assetClasses: new Map(
      events.map((e) => [e.instrumentId, "listed-security"] as const),
    ),
  };
}

function gainsPool(events: readonly TradeEvent[], year: number) {
  return carryforwardPool(
    gainsNetOf(computeTaxHistory(events, listed(events))),
    year,
    4,
  );
}

describe("the capital-gains pool over a ledger", () => {
  it("passes a year through unchanged when nothing was ever negative", () => {
    const events = yearRoundTrip("X", 2026, 2026, "1000", "1300");

    const result = gainsPool(events, 2026);

    expect(result.finalNet).toBe("300");
    expect(result.steps.every((s) => s.consumedFromCarryforward === "0")).toBe(
      true,
    );
  });

  it("carries a realistic sequence of gains and losses oldest-first over 4 years", () => {
    const events = [
      ...yearRoundTrip("A", 2021, 2022, "2000", "1000"), // -1040 (cost 2000 × 1.020)
      ...yearRoundTrip("B", 2023, 2023, "1000", "1400"), // +400
      ...yearRoundTrip("C", 2024, 2024, "1000", "800"), // -200
      ...yearRoundTrip("D", 2025, 2025, "1000", "1300"), // +300
      ...yearRoundTrip("E", 2026, 2026, "1000", "2000"), // +1000
    ];

    const result = gainsPool(events, 2026);

    expect(result.steps.map((s) => [s.year, s.ownNet, s.finalNet])).toEqual([
      [2022, "-1040", "-1040"],
      [2023, "400", "0"], // 400 of the -1040 consumed
      [2024, "-200", "-200"], // new loss on top of the remaining -640
      [2025, "300", "0"], // consumes 300 of the oldest (2022) remainder
      [2026, "1000", "460"], // consumes the last 340 from 2022, then 200 from 2024
    ]);
    expect(result.steps[4]!.consumedFromCarryforward).toBe("540");
    expect(result.finalNet).toBe("460");
  });

  it("lets a loss older than 4 years expire unused", () => {
    const events = [
      ...yearRoundTrip("A", 2020, 2021, "2000", "1000"), // -1000, in 2021 — 5 years before 2026
      ...yearRoundTrip("B", 2026, 2026, "1000", "1500"), // +500 in the target year
    ];

    const result = gainsPool(events, 2026);

    expect(result.steps[0]!.year).toBe(2022);
    expect(result.finalNet).toBe("500");
  });

  it("never lets pending losses go negative or overshoot the offsetting gain", () => {
    const events = [
      ...yearRoundTrip("A", 2021, 2022, "1000", "700"), // -320 (cost 1000 × 1.020)
      ...yearRoundTrip("B", 2026, 2026, "1000", "1100"), // +100, less than the loss
    ];

    const result = gainsPool(events, 2026);

    const finalStep = result.steps[result.steps.length - 1]!;
    expect(finalStep.consumedFromCarryforward).toBe("100");
    expect(finalStep.finalNet).toBe("0");
    expect(finalStep.pendingLossRemaining).toBe("220"); // 320 - 100, still available for 2027
  });
  it("a deferred loss integrated in a later year joins that year's net and carries from there", () => {
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2024-01-01" }),
      trade("SELL", "X", "10", "700", { ts: "2024-06-01" }), // -300, deferred
      trade("BUY", "X", "10", "750", { ts: "2024-07-01" }),
      trade("SELL", "X", "10", "800", { ts: "2026-06-01" }), // +12.5 (cost 750 × 1.050), integrates -300
      ...yearRoundTrip("Y", 2027, 2027, "1000", "1400"), // +400
    ];

    const result = gainsPool(events, 2027);

    expect(result.steps.map((s) => [s.year, s.ownNet, s.finalNet])).toEqual([
      [2023, "0", "0"],
      [2024, "0", "0"], // nothing computes in the year of the deferral
      [2025, "0", "0"],
      [2026, "-287.5", "-287.5"],
      [2027, "400", "112.5"],
    ]);
    expect(result.finalNet).toBe("112.5");
  });
  it("the four years run from the year a deferred loss computes, not from the sale that deferred it", () => {
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2020-01-01" }),
      trade("SELL", "X", "10", "700", { ts: "2021-06-01" }), // -312 (cost 1000 × 1.012), deferred
      trade("BUY", "X", "10", "750", { ts: "2021-07-01" }),
      trade("SELL", "X", "10", "800", { ts: "2025-06-01" }), // -81.25 (cost 750 × 1.175), integrates -312
      ...yearRoundTrip("Y", 2029, 2029, "1000", "1400"), // +400
    ];

    const result = gainsPool(events, 2029);

    expect(result.steps[0]).toMatchObject({ year: 2025, ownNet: "-393.25" });
    expect(result.finalNet).toBe("6.75");
  });
});

describe("carryforwardPools", () => {
  const nets =
    (byYear: Record<number, string>) =>
    (year: number): Decimal =>
      new Decimal(byYear[year] ?? "0");

  it("crosses a year's negative pool against up to the limit of the other's same-year balance", () => {
    const result = carryforwardPools(
      [
        nets({ 2025: "200", 2026: "-1000" }),
        nets({ 2025: "-50", 2026: "300" }),
      ],
      2026,
      4,
      "0.25",
    );
    const [gains, income] = result.pools;
    expect(gains.steps[3]).toMatchObject({
      crossOffset: "-50",
      finalNet: "150",
    });
    expect(income.steps[3]).toMatchObject({ crossOffset: "50", finalNet: "0" });
    expect(gains.steps[4]).toMatchObject({
      crossOffset: "75",
      finalNet: "-925",
    });
    expect(income.finalNet).toBe("225");
    expect(result.savingsBase).toBe("225");
  });

  const cross = (
    gains: Record<number, string>,
    income: Record<number, string>,
  ) => carryforwardPools([nets(gains), nets(income)], 2025, 4, "0.25");

  it("lets the year's cross and an earlier loss's cross share one 25% limit", () => {
    const result = cross({ 2024: "-3000", 2025: "-400" }, { 2025: "2000" });
    const [gains, income] = result.pools;
    expect(income.steps[4]).toMatchObject({
      crossOffset: "-400",
      absorbedFromOther: "100",
      finalNet: "1500",
    });
    expect(gains.steps[4]).toMatchObject({
      crossOffset: "400",
      crossedToOther: "100",
      finalNet: "0",
      pendingLossRemaining: "2900",
    });
  });

  it("absorbs a pool's own pending loss before crossing what is left", () => {
    const [gains, income] = cross(
      { 2024: "-1000", 2025: "600" },
      { 2025: "2000" },
    ).pools;
    expect(gains.steps[4]).toMatchObject({
      consumedFromCarryforward: "600",
      crossedToOther: "400",
      pendingLossRemaining: "0",
    });
    expect(income.finalNet).toBe("1600");
  });

  it("crosses an earlier loss only into what the other pool has left after its own", () => {
    const [gains, income] = cross(
      { 2024: "-1000" },
      { 2024: "-1900", 2025: "2000" },
    ).pools;
    expect(income.steps[4]).toMatchObject({
      consumedFromCarryforward: "1900",
      absorbedFromOther: "100",
      finalNet: "0",
    });
    expect(gains.finalNet).toBe("0");
    expect(gains.steps[4]!.pendingLossRemaining).toBe("900");
  });

  it("never crosses a year's own loss as if it were pending", () => {
    const [gains, income] = cross({ 2025: "-1000" }, { 2025: "2000" }).pools;
    expect(gains.steps[4]).toMatchObject({
      crossOffset: "500",
      crossedToOther: "0",
      finalNet: "-500",
    });
    expect(income.finalNet).toBe("1500");
  });
});
