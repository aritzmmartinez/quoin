import { describe, expect, it } from "vitest";

import {
  KRAKEN_SOURCE,
  type LedgerEvent,
  TRADE_REPUBLIC_SOURCE,
} from "../domain";

import { savingsIncomeByType, savingsIncomeOf } from "./savings-income";

const MADRID = "Europe/Madrid";

const income = (over: Record<string, unknown>): LedgerEvent =>
  ({
    currency: "EUR",
    account: "TR",
    source: TRADE_REPUBLIC_SOURCE,
    externalId: String(over.id),
    taxWithheld: "0",
    ...over,
  }) as LedgerEvent;

const EVENTS: LedgerEvent[] = [
  income({
    id: "i-dec",
    ts: new Date("2027-01-01T07:00:00Z"),
    type: "INTEREST",
    grossAmount: "4.00",
  }),
  income({
    id: "i-mar",
    ts: new Date("2026-03-01T07:00:00Z"),
    type: "INTEREST",
    grossAmount: "3.50",
  }),
  income({
    id: "sb",
    ts: new Date("2026-04-02T10:00:00Z"),
    type: "DIVIDEND",
    instrumentId: "IE00TEST0001",
    grossAmount: "1.25",
    funding: "IN_KIND",
  }),
  income({
    id: "div",
    ts: new Date("2026-05-02T10:00:00Z"),
    type: "DIVIDEND",
    instrumentId: "US00TEST0002",
    grossAmount: "6.10",
  }),
  income({
    id: "reward",
    source: KRAKEN_SOURCE,
    account: "kraken",
    ts: new Date("2026-05-03T10:00:00Z"),
    type: "DIVIDEND",
    instrumentId: "TESTCOIN",
    grossAmount: "0.40",
    funding: "IN_KIND",
  }),
];

describe("savingsIncomeByType", () => {
  it("splits the year's gross into interest, saveback and dividends, leaving a Kraken reward out", () => {
    expect(savingsIncomeByType(EVENTS, 2026, MADRID)).toEqual({
      interest: "7.50",
      saveback: "1.25",
      dividends: "6.10",
    });
  });

  it("adds up to the gross the savings base reads", () => {
    const split = savingsIncomeByType(EVENTS, 2026, MADRID);
    const sum =
      Number(split.interest) + Number(split.saveback) + Number(split.dividends);
    expect(sum.toFixed(2)).toBe(
      savingsIncomeOf(EVENTS, MADRID, null).grossOf(2026).toFixed(2),
    );
  });
});
