import { describe, expect, it } from "vitest";

import type { Instrument } from "~/core/domain";
import { es } from "./i18n";
import type { MarketValue, Position, TradeMeta } from "~/core/projections";

import {
  DEFAULT_SORT,
  filterPortfolioRows,
  groupPortfolioRows,
  nextSort,
  parsePortfolioView,
  parseSort,
  sortPortfolioRows,
  toPortfolioRows,
  totalInvested,
  totalMarketValue,
  totalUnrealizedPnL,
  type PortfolioRow,
} from "./portfolio";

const instruments: Instrument[] = [
  {
    id: "IE00TEST0031",
    name: "Test World Equity",
    type: "ETF",
    thesis: "CORE",
  },
  {
    id: "NL00TEST0032",
    name: "Test Semiconductors NV",
    type: "STOCK",
    thesis: "CONVICTION",
  },
  {
    id: "BTC",
    name: "Bitcoin",
    type: "CRYPTO",
    thesis: "TACTICAL",
  },
];

function position(
  overrides: Partial<Position> & Pick<Position, "instrumentId">,
): Position {
  return {
    quantity: "10",
    costBasis: "1000",
    averageCost: "100",
    realizedPnL: "0",
    ...overrides,
  };
}

const meta = new Map<string, TradeMeta>([
  [
    "IE00TEST0031",
    {
      firstTradeAt: new Date("2026-01-01"),
      lastTradeAt: new Date("2026-06-01"),
      tradeCount: 3,
    },
  ],
]);

const noMarket = new Map<string, MarketValue>();

describe("toPortfolioRows", () => {
  it("joins position, instrument, trade meta and market values", () => {
    const market = new Map<string, MarketValue>([
      [
        "IE00TEST0031",
        { marketValue: "1200", unrealizedPnL: "200", weight: "1.000000" },
      ],
    ]);
    const rows = toPortfolioRows(
      [position({ instrumentId: "IE00TEST0031" })],
      instruments,
      meta,
      market,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      name: "Test World Equity",
      type: "ETF",
      tradeCount: 3,
      marketValue: "1200",
      unrealizedPnL: "200",
      weight: "1.000000",
      firstTradeAt: new Date("2026-01-01").toISOString(),
    });
  });

  it("leaves market fields null when the position is unpriced", () => {
    const rows = toPortfolioRows(
      [position({ instrumentId: "IE00TEST0031" })],
      instruments,
      meta,
      noMarket,
    );
    expect(rows[0]?.marketValue).toBeNull();
    expect(rows[0]?.weight).toBeNull();
  });

  it("excludes closed positions (quantity 0)", () => {
    const rows = toPortfolioRows(
      [
        position({ instrumentId: "IE00TEST0031" }),
        position({
          instrumentId: "NL00TEST0032",
          quantity: "0",
          costBasis: "0",
        }),
      ],
      instruments,
      meta,
      noMarket,
    );
    expect(rows.map((r) => r.instrumentId)).toEqual(["IE00TEST0031"]);
  });

  it("falls back gracefully when the instrument is unknown", () => {
    const rows = toPortfolioRows(
      [position({ instrumentId: "UNKNOWN" })],
      instruments,
      meta,
      noMarket,
    );
    expect(rows[0]?.name).toBe("UNKNOWN");
    expect(rows[0]?.type).toBeNull();
    expect(rows[0]?.tradeCount).toBe(0);
  });
});

const market = new Map<string, MarketValue>([
  [
    "IE00TEST0031",
    { marketValue: "6000", unrealizedPnL: "1000", weight: "0.400000" },
  ],
  ["BTC", { marketValue: "9000", unrealizedPnL: "1000", weight: "0.600000" }],
  // NL00TEST0032 intentionally unpriced
]);

const rows: PortfolioRow[] = toPortfolioRows(
  [
    position({
      instrumentId: "IE00TEST0031",
      costBasis: "5000",
      quantity: "40",
    }),
    position({
      instrumentId: "NL00TEST0032",
      costBasis: "2000",
      quantity: "3",
    }),
    position({ instrumentId: "BTC", costBasis: "8000", quantity: "0.5" }),
  ],
  instruments,
  meta,
  market,
);

describe("sortPortfolioRows", () => {
  it("sorts by cost basis descending", () => {
    const sorted = sortPortfolioRows(
      rows,
      { key: "costBasis", dir: "desc" },
      es.labels,
      "es",
    );
    expect(sorted.map((r) => r.instrumentId)).toEqual([
      "BTC",
      "IE00TEST0031",
      "NL00TEST0032",
    ]);
  });

  it("sorts by name ascending using locale order", () => {
    const sorted = sortPortfolioRows(
      rows,
      { key: "name", dir: "asc" },
      es.labels,
      "es",
    );
    expect(sorted.map((r) => r.name)).toEqual([
      "Bitcoin",
      "Test Semiconductors NV",
      "Test World Equity",
    ]);
  });

  it("pushes unpriced rows to the bottom regardless of direction", () => {
    const desc = sortPortfolioRows(
      rows,
      { key: "weight", dir: "desc" },
      es.labels,
      "es",
    );
    expect(desc.map((r) => r.instrumentId)).toEqual([
      "BTC",
      "IE00TEST0031",
      "NL00TEST0032",
    ]);
    const asc = sortPortfolioRows(
      rows,
      { key: "weight", dir: "asc" },
      es.labels,
      "es",
    );
    expect(asc.at(-1)?.instrumentId).toBe("NL00TEST0032");
    expect(asc[0]?.instrumentId).toBe("IE00TEST0031");
  });

  it("does not mutate the input", () => {
    const before = rows.map((r) => r.instrumentId);
    sortPortfolioRows(rows, { key: "quantity", dir: "asc" }, es.labels, "es");
    expect(rows.map((r) => r.instrumentId)).toEqual(before);
  });
});

describe("parseSort", () => {
  it("defaults to weight descending (heaviest holdings first)", () => {
    expect(DEFAULT_SORT).toEqual({ key: "weight", dir: "desc" });
    expect(parseSort(new URLSearchParams())).toEqual(DEFAULT_SORT);
  });

  it("rejects an invalid sort key", () => {
    expect(parseSort(new URLSearchParams("sort=hacktheplanet"))).toEqual(
      DEFAULT_SORT,
    );
  });

  it("reads a valid key and direction", () => {
    expect(parseSort(new URLSearchParams("sort=name&dir=asc"))).toEqual({
      key: "name",
      dir: "asc",
    });
  });

  it("defaults direction to the column's natural direction", () => {
    expect(parseSort(new URLSearchParams("sort=name"))).toEqual({
      key: "name",
      dir: "asc",
    });
  });
});

describe("nextSort", () => {
  it("toggles direction on the active column", () => {
    expect(
      nextSort("marketValue", { key: "marketValue", dir: "desc" }),
    ).toEqual({
      key: "marketValue",
      dir: "asc",
    });
  });

  it("switches column at its natural direction", () => {
    expect(nextSort("name", { key: "weight", dir: "desc" })).toEqual({
      key: "name",
      dir: "asc",
    });
  });
});

describe("totals", () => {
  it("sums cost basis with decimal precision", () => {
    expect(totalInvested(rows)).toBe("15000.00");
  });

  it("sums market value over priced rows only", () => {
    expect(totalMarketValue(rows)).toBe("15000.00"); // 6000 + 9000
  });

  it("sums unrealized P&L over priced rows only", () => {
    expect(totalUnrealizedPnL(rows)).toBe("2000.00"); // 1000 + 1000
  });

  it("returns null totals when nothing is priced", () => {
    const unpriced = toPortfolioRows(
      [position({ instrumentId: "IE00TEST0031" })],
      instruments,
      meta,
      noMarket,
    );
    expect(totalMarketValue(unpriced)).toBeNull();
    expect(totalUnrealizedPnL(unpriced)).toBeNull();
  });
});

describe("portfolio view", () => {
  it("states the return of each priced row over its own cost, and none unpriced", () => {
    const byId = new Map(rows.map((row) => [row.instrumentId, row]));
    expect(byId.get("IE00TEST0031")?.returnPct).toBe("0.200000");
    expect(byId.get("BTC")?.returnPct).toBe("0.125000");
    expect(byId.get("NL00TEST0032")?.returnPct).toBeNull();
  });

  it("files by effective category, an ETF nobody classified apart, with each group's totals", () => {
    expect(
      groupPortfolioRows(rows).map((g) => ({
        group: g.group,
        ids: g.rows.map((row) => row.instrumentId),
        marketValue: g.marketValue,
        weight: g.weight,
      })),
    ).toEqual([
      {
        group: "equity",
        ids: ["NL00TEST0032"],
        marketValue: null,
        weight: null,
      },
      {
        group: "crypto",
        ids: ["BTC"],
        marketValue: "9000.00",
        weight: "0.600000",
      },
      {
        group: "unclassified",
        ids: ["IE00TEST0031"],
        marketValue: "6000.00",
        weight: "0.400000",
      },
    ]);
  });

  it("reads the view from the URL and filters by category and search", () => {
    const view = parsePortfolioView(
      new URLSearchParams("group=none&category=crypto&q=bit"),
    );
    expect(view).toEqual({
      grouping: "none",
      category: "crypto",
      query: "bit",
    });
    expect(filterPortfolioRows(rows, view).map((r) => r.instrumentId)).toEqual([
      "BTC",
    ]);
    expect(parsePortfolioView(new URLSearchParams("category=gold"))).toEqual({
      grouping: "category",
      category: null,
      query: "",
    });
  });
});
