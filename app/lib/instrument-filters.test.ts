import { describe, expect, it } from "vitest";

import type { Thesis } from "~/core/domain";

import {
  filterInstruments,
  parseInstrumentFilter,
  pendingCounts,
  pendingOf,
  viewOnlyChange,
} from "./instrument-filters";

type Row = Parameters<typeof pendingOf>[0] & {
  id: string;
  name: string;
  thesis: Thesis | null;
};

function row(over: Partial<Row> = {}): Row {
  return {
    id: "IE00TEST0001",
    name: "World Fund",
    quoteSymbol: "WLD.DE",
    exposureKind: "EQUITY_FUND",
    holdingsCount: 100,
    type: "ETF",
    ter: "0.0022",
    exposure: { kind: "EQUITY_FUND", source: "user" },
    isClosed: false,
    thesis: "CORE",
    ...over,
  };
}

describe("pendingOf", () => {
  it("lists what a held instrument lacks", () => {
    expect(pendingOf(row())).toEqual([]);
    expect(
      pendingOf(
        row({
          quoteSymbol: null,
          holdingsCount: 0,
          ter: null,
        }),
      ),
    ).toEqual(["noSymbol", "noComposition", "noTer"]);
    expect(
      pendingOf(
        row({
          exposureKind: null,
          exposure: { kind: null, source: "none" },
        }),
      ),
    ).toEqual(["unclassified"]);
  });

  it("asks a TER only of a fund and a composition only of an equity fund", () => {
    expect(
      pendingOf(
        row({
          type: "STOCK",
          ter: null,
          exposureKind: null,
          exposure: { kind: "COMPANY", source: "derived" },
          holdingsCount: 0,
        }),
      ),
    ).toEqual([]);
  });

  it("asks nothing of a closed instrument", () => {
    expect(pendingOf(row({ quoteSymbol: null, isClosed: true }))).toEqual([]);
  });
});

describe("pendingCounts", () => {
  it("counts each lack once per instrument", () => {
    expect(
      pendingCounts([row({ quoteSymbol: null }), row({ ter: null }), row()]),
    ).toEqual({ noSymbol: 1, noComposition: 0, noTer: 1, unclassified: 0 });
  });
});

describe("filterInstruments", () => {
  const items = [
    row({ id: "A", name: "Alpha World" }),
    row({ id: "B", name: "Beta Gold", quoteSymbol: null }),
    row({ id: "C", name: "Gamma Bond", isClosed: true, thesis: null }),
  ];
  const ids = (list: Row[]) => list.map((i) => i.id);

  it("filters by state and by what is pending", () => {
    expect(ids(filterInstruments(items, "all", ""))).toEqual(["A", "B", "C"]);
    expect(ids(filterInstruments(items, "pending", ""))).toEqual(["B"]);
    expect(ids(filterInstruments(items, "noSymbol", ""))).toEqual(["B"]);
    expect(ids(filterInstruments(items, "held", ""))).toEqual(["A", "B"]);
    expect(ids(filterInstruments(items, "closed", ""))).toEqual(["C"]);
    expect(ids(filterInstruments(items, "noThesis", ""))).toEqual(["C"]);
  });

  it("keeps no thesis out of pending", () => {
    expect(pendingOf(row({ thesis: null }))).toEqual([]);
  });

  it("searches name, id and symbol on top of the filter", () => {
    expect(ids(filterInstruments(items, "all", "gold"))).toEqual(["B"]);
    expect(ids(filterInstruments(items, "held", "wld.de"))).toEqual(["A"]);
  });
});

describe("parseInstrumentFilter", () => {
  it("falls back to all for anything it does not know", () => {
    expect(parseInstrumentFilter(new URLSearchParams("filter=noTer"))).toBe(
      "noTer",
    );
    expect(parseInstrumentFilter(new URLSearchParams("filter=x"))).toBe("all");
    expect(parseInstrumentFilter(new URLSearchParams())).toBe("all");
  });
});

describe("viewOnlyChange", () => {
  const at = (search: string) =>
    new URL(`http://localhost/instruments${search}`);

  it("skips the loader when only the filter or the search changes", () => {
    expect(
      viewOnlyChange({ currentUrl: at(""), nextUrl: at("?filter=noTer") }),
    ).toBe(true);
    expect(
      viewOnlyChange({
        currentUrl: at("?filter=held"),
        nextUrl: at("?filter=held&q=gold"),
      }),
    ).toBe(true);
  });

  it("revalidates after any action, whatever the URL", () => {
    expect(
      viewOnlyChange({
        currentUrl: at(""),
        nextUrl: at("?filter=noTer"),
        formMethod: "POST",
      }),
    ).toBe(false);
    expect(
      viewOnlyChange({
        currentUrl: at("?q=a"),
        nextUrl: at("?q=a"),
        formMethod: "POST",
      }),
    ).toBe(false);
  });

  it("revalidates on an explicit revalidate, which keeps the URL", () => {
    expect(
      viewOnlyChange({ currentUrl: at("?q=a"), nextUrl: at("?q=a") }),
    ).toBe(false);
  });

  it("revalidates when any other param or the path changes", () => {
    expect(
      viewOnlyChange({ currentUrl: at(""), nextUrl: at("?filter=x&sort=2") }),
    ).toBe(false);
    expect(
      viewOnlyChange({
        currentUrl: at("?size=10"),
        nextUrl: at("?page=2&size=25"),
      }),
    ).toBe(true);
    expect(
      viewOnlyChange({
        currentUrl: at(""),
        nextUrl: new URL("http://localhost/portfolio?filter=noTer"),
      }),
    ).toBe(false);
  });
});
