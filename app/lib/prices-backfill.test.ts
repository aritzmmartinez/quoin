import { describe, expect, it } from "vitest";

import {
  MarketDataUnavailableError,
  type HistoryRange,
  type MarketDataProvider,
  type PriceRepository,
  type PriceSnapshot,
  type Quote,
} from "~/core/ports";

import { rateBookFrom } from "~/core/fx";

import type { EnsureRates } from "./fx-sync";
import {
  backfillInstruments,
  isHistoryRange,
  medianGapDays,
  rangeCovering,
  rangeSince,
  widerRange,
} from "./prices-backfill";

const MADRID = "Europe/Madrid";

const day = (iso: string) => new Date(`${iso}T07:00:00.000Z`);

const NO_RATES: EnsureRates = async () => ({
  book: new Map(),
  unavailable: [],
});

function fakeProvider(history: Record<string, Quote[]>): {
  provider: MarketDataProvider;
  asked: string[];
} {
  const asked: string[] = [];
  const provider: MarketDataProvider = {
    sourceOf: () => "FAKE",
    getQuote: async () => null,
    getHistory: async (symbol: string, _range: HistoryRange) => {
      asked.push(symbol);
      return history[symbol] ?? [];
    },
  };
  return { provider, asked };
}

function fakeRepository(): { prices: PriceRepository; saved: PriceSnapshot[] } {
  const saved: PriceSnapshot[] = [];
  const prices = {
    saveMany: async (snapshots: readonly PriceSnapshot[]) => {
      saved.push(...snapshots);
      return snapshots.length;
    },
  } as unknown as PriceRepository;
  return { prices, saved };
}

const quote = (iso: string, price: string): Quote => ({
  symbol: "AAA.DE",
  price,
  currency: "EUR",
  asOf: day(iso),
});

describe("medianGapDays", () => {
  it("is one day for a daily series", () => {
    expect(
      medianGapDays([
        { asOf: day("2026-01-05") },
        { asOf: day("2026-01-06") },
        { asOf: day("2026-01-07") },
      ]),
    ).toBe(1);
  });

  it("is zero when there is nothing to measure", () => {
    expect(medianGapDays([{ asOf: day("2026-01-05") }])).toBe(0);
  });
});

describe("backfillInstruments", () => {
  it("stores every candle under the instrument, with the provider's source", async () => {
    const { provider } = fakeProvider({
      "AAA.DE": [quote("2026-01-05", "10"), quote("2026-01-06", "11")],
    });
    const { prices, saved } = fakeRepository();

    const [report] = await backfillInstruments(
      provider,
      prices,
      [{ id: "XS00TEST0001", quoteSymbol: "AAA.DE" }],
      "5y",
      NO_RATES,
      MADRID,
    );

    expect(report?.written).toBe(2);
    expect(report?.currency).toBe("EUR");
    expect(report?.weekly).toBe(false);
    expect(saved.map((s) => s.instrumentId)).toEqual([
      "XS00TEST0001",
      "XS00TEST0001",
    ]);
    expect(saved[0]?.source).toBe("FAKE");
  });

  it("stores a history in another currency once the ECB publishes its rates", async () => {
    const { provider } = fakeProvider({
      AAA: [
        { ...quote("2026-01-05", "10"), symbol: "AAA", currency: "USD" },
        { ...quote("2026-01-06", "11"), symbol: "AAA", currency: "USD" },
      ],
    });
    const { prices, saved } = fakeRepository();
    const asked: [string, string][] = [];
    const rates: EnsureRates = async (needs) => {
      asked.push(...needs);
      return {
        book: rateBookFrom([
          {
            source: "ECB",
            base: "EUR",
            quote: "USD",
            day: "2026-01-05",
            rate: "1.1",
          },
        ]),
        unavailable: [],
      };
    };

    const [report] = await backfillInstruments(
      provider,
      prices,
      [{ id: "XS00TEST0001", quoteSymbol: "AAA" }],
      "5y",
      rates,
      MADRID,
    );

    expect(asked).toEqual([["USD", "2026-01-05"]]);
    expect(report).toMatchObject({
      written: 2,
      noRateSeries: null,
      rateConflicts: [],
    });
    expect(saved.map((s) => s.currency)).toEqual(["USD", "USD"]);
  });

  it("carries a rate conflict to the report, as the import does", async () => {
    const { provider } = fakeProvider({
      AAA: [{ ...quote("2026-01-05", "10"), symbol: "AAA", currency: "USD" }],
    });
    const { prices } = fakeRepository();
    const conflict = {
      currency: "USD",
      day: "2026-04-02",
      stored: "1.2002",
      incoming: "1.2003",
    };

    const [report] = await backfillInstruments(
      provider,
      prices,
      [{ id: "XS00TEST0001", quoteSymbol: "AAA" }],
      "5y",
      async () => ({
        book: rateBookFrom([
          {
            source: "ECB",
            base: "EUR",
            quote: "USD",
            day: "2026-01-05",
            rate: "1.1",
          },
        ]),
        unavailable: [],
        conflicts: [conflict],
      }),
      MADRID,
    );

    expect(report).toMatchObject({ written: 1, rateConflicts: [conflict] });
  });

  it("stores nothing when the ECB cannot be reached, and names the ECB, not Yahoo", async () => {
    const { provider } = fakeProvider({
      AAA: [{ ...quote("2026-01-05", "10"), symbol: "AAA", currency: "USD" }],
    });
    const { prices, saved } = fakeRepository();

    const [report] = await backfillInstruments(
      provider,
      prices,
      [{ id: "XS00TEST0001", quoteSymbol: "AAA" }],
      "5y",
      async () => ({ book: new Map(), unavailable: ["USD"] }),
      MADRID,
    );

    expect(report).toMatchObject({
      written: 0,
      ratesUnavailable: "USD",
      unavailable: null,
      noRateSeries: null,
    });
    expect(saved).toEqual([]);
  });

  it("stores nothing for a currency the ECB publishes no rates for, and says which", async () => {
    const { provider } = fakeProvider({
      AAA: [
        { ...quote("2026-01-05", "10"), symbol: "AAA", currency: "XYZ" },
        { ...quote("2026-01-06", "11"), symbol: "AAA", currency: "XYZ" },
      ],
    });
    const { prices, saved } = fakeRepository();

    const [report] = await backfillInstruments(
      provider,
      prices,
      [{ id: "XS00TEST0001", quoteSymbol: "AAA" }],
      "5y",
      NO_RATES,
      MADRID,
    );

    expect(report).toMatchObject({ written: 0, noRateSeries: "XYZ" });
    expect(saved).toEqual([]);
  });

  it("flags a range the provider degraded to weekly candles", async () => {
    const { provider } = fakeProvider({
      "AAA.DE": [
        quote("2026-01-05", "10"),
        quote("2026-01-12", "11"),
        quote("2026-01-19", "12"),
      ],
    });
    const { prices } = fakeRepository();

    const [report] = await backfillInstruments(
      provider,
      prices,
      [{ id: "XS00TEST0001", quoteSymbol: "AAA.DE" }],
      "max",
      NO_RATES,
      MADRID,
    );

    expect(report?.weekly).toBe(true);
  });

  it("reports an empty history instead of writing anything", async () => {
    const { provider } = fakeProvider({});
    const { prices, saved } = fakeRepository();

    const [report] = await backfillInstruments(
      provider,
      prices,
      [{ id: "XS00TEST0001", quoteSymbol: "XS00TEST0001.SG" }],
      "5y",
      NO_RATES,
      MADRID,
    );

    expect(report).toMatchObject({ written: 0, first: null, last: null });
    expect(saved).toEqual([]);
  });

  it("asks one symbol at a time — the chart endpoint rate-limits", async () => {
    const { provider, asked } = fakeProvider({
      "AAA.DE": [quote("2026-01-05", "10")],
      "BBB.DE": [quote("2026-01-05", "20")],
    });
    const { prices } = fakeRepository();

    const reports = await backfillInstruments(
      provider,
      prices,
      [
        { id: "XS00TEST0001", quoteSymbol: "AAA.DE" },
        { id: "XS00TEST0002", quoteSymbol: "BBB.DE" },
      ],
      "1y",
      NO_RATES,
      MADRID,
    );

    expect(asked).toEqual(["AAA.DE", "BBB.DE"]);
    expect(reports).toHaveLength(2);
  });

  it("carries on past a provider that cannot answer and says so", async () => {
    const { provider } = fakeProvider({
      "BBB.DE": [quote("2026-01-05", "20")],
    });
    const busy: MarketDataProvider = {
      ...provider,
      getHistory: async (symbol, range) => {
        if (symbol === "AAA.DE") {
          throw new MarketDataUnavailableError(symbol, 429);
        }
        return provider.getHistory(symbol, range);
      },
    };
    const { prices } = fakeRepository();

    const [first, second] = await backfillInstruments(
      busy,
      prices,
      [
        { id: "XS00TEST0001", quoteSymbol: "AAA.DE" },
        { id: "XS00TEST0002", quoteSymbol: "BBB.DE" },
      ],
      "1y",
      NO_RATES,
      MADRID,
    );

    expect(first).toMatchObject({
      written: 0,
      unavailable: expect.stringContaining("429"),
    });
    expect(second).toMatchObject({ written: 1, unavailable: null });
  });

  it("keeps an empty answer apart from one that could not be asked", async () => {
    const { provider } = fakeProvider({});
    const { prices } = fakeRepository();

    const [report] = await backfillInstruments(
      provider,
      prices,
      [{ id: "XS00TEST0001", quoteSymbol: "NONE.DE" }],
      "1y",
      NO_RATES,
      MADRID,
    );

    expect(report).toMatchObject({
      written: 0,
      first: null,
      unavailable: null,
    });
  });
});

describe("isHistoryRange", () => {
  it("accepts the offered ranges and nothing else", () => {
    expect(isHistoryRange("5y")).toBe(true);
    expect(isHistoryRange("max")).toBe(true);
    expect(isHistoryRange("3y")).toBe(false);
  });
});

describe("rangeCovering", () => {
  const now = new Date("2026-10-07T12:00:00.000Z");
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);

  it("picks the smallest range that reaches the date with a week to spare", () => {
    expect(rangeCovering(daysAgo(30), now)).toBe("1y");
    expect(rangeCovering(daysAgo(358), now)).toBe("1y");
    expect(rangeCovering(daysAgo(359), now)).toBe("2y");
    expect(rangeCovering(daysAgo(1000), now)).toBe("5y");
    expect(rangeCovering(daysAgo(3000), now)).toBe("10y");
  });

  it("falls back to the whole history beyond ten years", () => {
    expect(rangeCovering(daysAgo(4000), now)).toBe("max");
  });
});

describe("rangeSince", () => {
  const now = new Date("2026-10-07T12:00:00.000Z");
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);

  it("never asks for less than the default range", () => {
    expect(rangeSince(daysAgo(30), now)).toBe("5y");
    expect(rangeSince(null, now)).toBe("5y");
  });

  it("widens past the default when the oldest date is further back", () => {
    expect(rangeSince(daysAgo(2000), now)).toBe("10y");
    expect(rangeSince(daysAgo(4000), now)).toBe("max");
  });

  it("keeps the wider of two ranges", () => {
    expect(widerRange("1y", "5y")).toBe("5y");
    expect(widerRange("max", "2y")).toBe("max");
  });
});
