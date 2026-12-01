import { describe, expect, it } from "vitest";

import {
  resolveIntrinsic,
  type Instrument,
  type TradeEvent,
  type WeightedLeaf,
} from "../domain";
import {
  computeExposures,
  leafTotal,
  leafWeight,
  summarizeExposures,
  withLeafTotals,
} from "./exposures";
import { computeMarketValues, type MarketValue } from "./market-value";
import { computePositions, type Position } from "./positions";
import { jurisdictionOf } from "~/core/tax";

const BIZKAIA = jurisdictionOf("bizkaia");

const instrument = (over: Partial<Instrument> = {}): Instrument => ({
  id: "IE00TEST0101",
  name: "Synthetic World",
  type: "ETF",
  assetClass: "FUND",
  quoteSymbol: null,
  exposureKind: null,
  exposureLeafId: null,
  thesis: "CORE",
  ...over,
});

const position = (id: string, qty = "10"): Position =>
  ({
    instrumentId: id,
    quantity: qty,
    costBasis: "100",
    realizedPnL: "0",
  }) as Position;

const priced = (id: string, value: string | null): [string, MarketValue] => [
  id,
  { marketValue: value } as MarketValue,
];

const direct = (
  id: string,
  name: string,
  kind: "COMPANY" | "COMMODITY" | "CRYPTO" | "UNRESOLVED",
): WeightedLeaf[] => [{ leaf: { kind, id }, name, weight: "1" }];

describe("resolveIntrinsic", () => {
  it("resolves a stock to itself", () => {
    const [leaf] = resolveIntrinsic(
      instrument({ id: "US00TEST0102", name: "Test Chips", type: "STOCK" }),
    );
    expect(leaf?.leaf).toEqual({ kind: "COMPANY", id: "US00TEST0102" });
    expect(leaf?.weight).toBe("1");
  });

  it("resolves crypto to itself", () => {
    const [leaf] = resolveIntrinsic(instrument({ id: "BTC", type: "CRYPTO" }));
    expect(leaf?.leaf).toEqual({ kind: "CRYPTO", id: "BTC" });
  });

  it("leaves an unmapped fund unresolved rather than guessing", () => {
    const [leaf] = resolveIntrinsic(instrument());
    expect(leaf?.leaf.kind).toBe("UNRESOLVED");
  });

  it("maps a gold ETC that TR reported as a plain ETF", () => {
    const [leaf] = resolveIntrinsic(
      instrument({
        id: "XS00TEST0104",
        name: "Synthetic Gold ETC",
        type: "ETF",
        exposureKind: "COMMODITY",
        exposureLeafId: "XAU",
      }),
    );
    expect(leaf?.leaf).toEqual({ kind: "COMMODITY", id: "XAU" });
  });

  it("keeps a bond fund unresolved: there is no holdings source", () => {
    const [leaf] = resolveIntrinsic(
      instrument({ id: "IE00TEST0105", exposureKind: "BOND_FUND" }),
    );
    expect(leaf?.leaf).toEqual({ kind: "UNRESOLVED", id: "IE00TEST0105" });
  });

  it("keeps an equity fund unresolved until holdings exist", () => {
    const [leaf] = resolveIntrinsic(
      instrument({ exposureKind: "EQUITY_FUND" }),
    );
    expect(leaf?.leaf.kind).toBe("UNRESOLVED");
  });

  it("lets an explicit mapping override the type default", () => {
    const [leaf] = resolveIntrinsic(
      instrument({
        id: "X",
        type: "STOCK",
        exposureKind: "COMMODITY",
        exposureLeafId: "XAG",
      }),
    );
    expect(leaf?.leaf).toEqual({ kind: "COMMODITY", id: "XAG" });
  });

  it("always produces weights summing to 1", () => {
    for (const kind of [
      "COMPANY",
      "COMMODITY",
      "CRYPTO",
      "BOND_FUND",
      "EQUITY_FUND",
    ] as const) {
      const leaves = resolveIntrinsic(
        instrument({ exposureKind: kind, exposureLeafId: "L" }),
      );
      const sum = leaves.reduce((s, l) => s + Number(l.weight), 0);
      expect(sum).toBe(1);
    }
  });
});

describe("computeExposures", () => {
  it("merges a leaf reached by several routes and keeps each route", () => {
    const exposures = computeExposures(
      [position("CHIP"), position("WORLD")],
      new Map([priced("CHIP", "1250.00"), priced("WORLD", "3900.00")]),
      new Map<string, WeightedLeaf[]>([
        ["CHIP", direct("US00TEST0102", "Test Chips", "COMPANY")],
        [
          "WORLD",
          [
            {
              leaf: { kind: "COMPANY", id: "US00TEST0102" },
              name: "Test Chips",
              weight: "0.045",
            },
          ],
        ],
      ]),
      new Map([
        ["CHIP", "Test Chips"],
        ["WORLD", "Synthetic World Fund"],
      ]),
    );

    expect(exposures).toHaveLength(1);
    const nvidia = exposures[0]!;
    expect(leafTotal(nvidia)).toBe("1425.5");
    expect(nvidia.name).toBe("Test Chips");
    expect(nvidia.contributions).toEqual([
      {
        instrumentId: "CHIP",
        instrumentName: "Test Chips",
        value: "1250.00",
        weightInParent: null,
      },
      {
        instrumentId: "WORLD",
        instrumentName: "Synthetic World Fund",
        value: "175.50",
        weightInParent: "0.045",
      },
    ]);
  });

  it("names a constituent's contribution after the fund, not the company", () => {
    const [exposure] = computeExposures(
      [position("WORLD")],
      new Map([priced("WORLD", "3900.00")]),
      new Map<string, WeightedLeaf[]>([
        [
          "WORLD",
          [
            {
              leaf: { kind: "COMPANY", id: "US00TEST0102" },
              name: "Test Chips Corp",
              weight: "0.045",
            },
          ],
        ],
      ]),
      new Map([["WORLD", "Synthetic World Fund"]]),
    );

    expect(exposure?.name).toBe("Test Chips Corp");
    expect(exposure?.contributions).toEqual([
      {
        instrumentId: "WORLD",
        instrumentName: "Synthetic World Fund",
        value: "175.50",
        weightInParent: "0.045",
      },
    ]);
  });

  it("marks a direct holding with a null weight, not a weight of 1", () => {
    const [exposure] = computeExposures(
      [position("GOLD")],
      new Map([priced("GOLD", "950.00")]),
      new Map([["GOLD", direct("XAU", "Synthetic Gold ETC", "COMMODITY")]]),
    );
    expect(exposure?.contributions[0]?.weightInParent).toBeNull();
  });

  it("keeps commodity and crypto apart from companies", () => {
    const exposures = computeExposures(
      [position("GOLD"), position("BTC")],
      new Map([priced("GOLD", "950.00"), priced("BTC", "700.00")]),
      new Map([
        ["GOLD", direct("XAU", "Oro", "COMMODITY")],
        ["BTC", direct("BTC", "Bitcoin", "CRYPTO")],
      ]),
    );
    expect(exposures.map((e) => e.leaf)).toEqual([
      { kind: "COMMODITY", id: "XAU" },
      { kind: "CRYPTO", id: "BTC" },
    ]);
  });

  it("sorts by total, descending", () => {
    const exposures = computeExposures(
      [position("A"), position("B"), position("C")],
      new Map([priced("A", "100"), priced("B", "900"), priced("C", "500")]),
      new Map([
        ["A", direct("a", "A", "COMPANY")],
        ["B", direct("b", "B", "COMPANY")],
        ["C", direct("c", "C", "COMPANY")],
      ]),
    );
    expect(exposures.map((e) => e.leaf.id)).toEqual(["b", "c", "a"]);
  });

  it("skips unpriced positions rather than valuing them at zero", () => {
    const exposures = computeExposures(
      [position("A")],
      new Map([priced("A", null)]),
      new Map([["A", direct("a", "A", "COMPANY")]]),
    );
    expect(exposures).toEqual([]);
  });

  it("skips closed positions", () => {
    const exposures = computeExposures(
      [position("A", "0")],
      new Map([priced("A", "100")]),
      new Map([["A", direct("a", "A", "COMPANY")]]),
    );
    expect(exposures).toEqual([]);
  });

  it("skips an instrument with no resolution instead of throwing", () => {
    const exposures = computeExposures(
      [position("A")],
      new Map([priced("A", "100")]),
      new Map(),
    );
    expect(exposures).toEqual([]);
  });
});

describe("summarizeExposures", () => {
  const exposures = computeExposures(
    [position("CHIP"), position("WORLD"), position("BONDS")],
    new Map([
      priced("CHIP", "1250.00"),
      priced("WORLD", "3900.00"),
      priced("BONDS", "2464.00"),
    ]),
    new Map([
      ["CHIP", direct("US00TEST0102", "Test Chips", "COMPANY")],
      ["WORLD", direct("IE00TEST0101", "Synthetic World", "UNRESOLVED")],
      ["BONDS", direct("IE00TEST0105", "Bonos", "UNRESOLVED")],
    ]),
  );

  it("reports unresolved value instead of hiding or spreading it", () => {
    const summary = summarizeExposures(exposures);
    expect(summary.total).toBe("7614");
    expect(summary.unresolved).toBe("6364");
    expect(summary.resolvedLeafCount).toBe(1);
  });

  it("is empty-safe", () => {
    expect(summarizeExposures([])).toEqual({
      total: "0",
      unresolved: "0",
      resolvedLeafCount: 0,
    });
  });
});

describe("total and weight carried on each leaf", () => {
  const exposures = computeExposures(
    [position("CHIP"), position("WORLD"), position("GOLD"), position("FUND")],
    new Map([
      priced("CHIP", "1250.00"),
      priced("WORLD", "3900.00"),
      priced("GOLD", "800.00"),
      priced("FUND", "333.33"),
    ]),
    new Map<string, WeightedLeaf[]>([
      ["CHIP", direct("US00TEST0102", "Test Chips", "COMPANY")],
      [
        "WORLD",
        [
          {
            leaf: { kind: "COMPANY", id: "US00TEST0102" },
            name: "Test Chips",
            weight: "0.045",
          },
          {
            leaf: { kind: "COMPANY", id: "US00TEST0103" },
            name: "Test Fruit",
            weight: "0.955",
          },
        ],
      ],
      ["GOLD", direct("XAU", "Gold", "COMMODITY")],
      ["FUND", direct("FUND", "Unmapped fund", "UNRESOLVED")],
    ]),
  );
  const { total } = summarizeExposures(exposures);

  it("are exactly what leafTotal and leafWeight derive, for every leaf", () => {
    for (const exposure of exposures) {
      expect(exposure.total).toBe(leafTotal(exposure));
      expect(exposure.weight).toBe(leafWeight(exposure, total));
    }
  });

  it("weigh against the sum of every leaf, unresolved included", () => {
    expect(total).toBe("6283.33");
    expect(exposures.find((e) => e.leaf.kind === "UNRESOLVED")?.weight).toBe(
      leafWeight(
        exposures.find((e) => e.leaf.kind === "UNRESOLVED")!,
        "6283.33",
      ),
    );
  });

  it("weigh against an explicit total when one is given", () => {
    const [leaf] = withLeafTotals(
      [{ ...exposures[0]!, contributions: exposures[0]!.contributions }],
      "10000",
    );
    expect(leaf?.weight).toBe(leafWeight(exposures[0]!, "10000"));
  });

  it("have no weight when everything is worth zero", () => {
    const [leaf] = withLeafTotals([
      {
        leaf: { kind: "COMPANY", id: "a" },
        name: "A",
        contributions: [
          {
            instrumentId: "A",
            instrumentName: "A",
            value: "0.00",
            weightInParent: null,
          },
        ],
      },
    ]);
    expect(leaf).toMatchObject({ total: "0", weight: null });
  });

  it("keep insertion order between leaves of equal total", () => {
    const tied = computeExposures(
      [position("A"), position("B"), position("C")],
      new Map([priced("A", "500"), priced("B", "900"), priced("C", "500")]),
      new Map([
        ["A", direct("a", "A", "COMPANY")],
        ["B", direct("b", "B", "COMPANY")],
        ["C", direct("c", "C", "COMPANY")],
      ]),
    );
    expect(tied.map((e) => e.leaf.id)).toEqual(["b", "a", "c"]);
  });
});

describe("leafWeight", () => {
  const [exposure] = computeExposures(
    [position("A")],
    new Map([priced("A", "1250.00")]),
    new Map([["A", direct("a", "A", "COMPANY")]]),
  );

  it("divides by the given total", () => {
    expect(leafWeight(exposure!, "12560")).toBe("0.099522");
  });

  it("returns null rather than dividing by zero", () => {
    expect(leafWeight(exposure!, "0")).toBeNull();
  });
});

describe("naming a leaf that several instruments reach", () => {
  const leaf = { kind: "COMPANY" as const, id: "BBG001S5TZJ6" };

  it("prefers the directly held position's name", () => {
    // Once identities merge, the broker's "Test Chips" and an issuer's "Test Chips Corp"
    // compete for one leaf. Without a rule the winner is whichever instrument
    // happened to be iterated first, which is not a rule.
    const exposures = computeExposures(
      [position("FUND"), position("US00TEST0102")],
      new Map([priced("FUND", "1000"), priced("US00TEST0102", "1200")]),
      new Map<string, WeightedLeaf[]>([
        ["FUND", [{ leaf, name: "Test Chips Corp", weight: "0.05" }]],
        ["US00TEST0102", [{ leaf, name: "Test Chips", weight: "1" }]],
      ]),
    );

    expect(exposures).toHaveLength(1);
    expect(exposures[0]?.name).toBe("Test Chips");
    expect(exposures[0]?.contributions).toHaveLength(2);
  });

  it("keeps both routes visible after the merge", () => {
    // The merged number is not the point; "9.7% direct, 1.6% via the fund" is.
    const exposures = computeExposures(
      [position("FUND"), position("US00TEST0102")],
      new Map([priced("FUND", "1000"), priced("US00TEST0102", "1200")]),
      new Map<string, WeightedLeaf[]>([
        ["FUND", [{ leaf, name: "Test Chips Corp", weight: "0.05" }]],
        ["US00TEST0102", [{ leaf, name: "Test Chips", weight: "1" }]],
      ]),
    );

    const routes = exposures[0]?.contributions ?? [];
    expect(routes.filter((c) => c.weightInParent === null)).toHaveLength(1);
    expect(routes.filter((c) => c.weightInParent !== null)).toHaveLength(1);
    expect(leafTotal(exposures[0]!)).toBe("1250");
  });

  it("falls back to the issuer's name when nothing is held directly", () => {
    const exposures = computeExposures(
      [position("FUND")],
      new Map([priced("FUND", "1000")]),
      new Map<string, WeightedLeaf[]>([
        ["FUND", [{ leaf, name: "Test Chips Corp", weight: "0.05" }]],
      ]),
    );
    expect(exposures[0]?.name).toBe("Test Chips Corp");
  });
});

describe("one contribution per instrument", () => {
  const buy = (id: string, n: number, gross: string): TradeEvent => ({
    id: `evt-${id}-${n}`,
    ts: new Date(`2025-0${n}-01`),
    type: "BUY",
    instrumentId: id,
    quantity: "1",
    price: gross,
    grossAmount: gross,
    fees: "0",
    currency: "EUR",
    account: "test",
    source: "TEST",
  });

  it("lists an instrument once however many times it was traded", () => {
    const events = [buy("CHIP", 1, "500"), buy("CHIP", 2, "700")];
    const positions = computePositions(events, BIZKAIA);
    const marketValues = computeMarketValues(
      positions,
      new Map([["CHIP", { price: "800", currency: "EUR" }]]),
      "EUR",
    );

    const exposures = computeExposures(
      positions,
      marketValues,
      new Map<string, WeightedLeaf[]>([
        ["CHIP", direct("US00TEST0102", "Test Chips", "COMPANY")],
      ]),
    );

    expect(exposures).toHaveLength(1);
    expect(exposures[0]!.contributions).toHaveLength(1);
    expect(leafTotal(exposures[0]!)).toBe("1600");
  });
});

describe("a leaf id stored without a category", () => {
  const coins = (exposureKind: Instrument["exposureKind"]) =>
    ["TESTCOINA", "TESTCOINB"].map((id) =>
      instrument({
        id,
        name: id,
        type: "CRYPTO",
        assetClass: "crypto",
        exposureKind,
        exposureLeafId: "TESTCOIN",
      }),
    );

  const exposuresOf = (instruments: Instrument[]) =>
    computeExposures(
      instruments.map((i) => position(i.id)),
      new Map(instruments.map((i) => priced(i.id, "100.00"))),
      new Map(instruments.map((i) => [i.id, resolveIntrinsic(i)])),
      new Map(instruments.map((i) => [i.id, i.name])),
    );

  it("keeps two instruments sharing it apart, each on its own id", () => {
    expect(exposuresOf(coins(null)).map((e) => e.leaf)).toEqual([
      { kind: "CRYPTO", id: "TESTCOINA" },
      { kind: "CRYPTO", id: "TESTCOINB" },
    ]);
  });

  it("merges them once the user chooses the category", () => {
    const exposures = exposuresOf(coins("CRYPTO"));
    expect(exposures.map((e) => e.leaf)).toEqual([
      { kind: "CRYPTO", id: "TESTCOIN" },
    ]);
    expect(leafTotal(exposures[0]!)).toBe("200");
  });
});
