import { describe, expect, it } from "vitest";

import { filterBySearch, matchesSearch, normalizeSearch } from "./search";

describe("normalizeSearch", () => {
  it("drops case and diacritics", () => {
    expect(normalizeSearch("  Interés ÁÉÍÓÚ Ñ ü ")).toBe("interes aeiou n u");
  });
});

describe("matchesSearch", () => {
  it("finds a term typed without accents", () => {
    expect(matchesSearch("proyeccion", ["Proyección"])).toBe(true);
  });

  it("finds a term typed with accents the text lacks", () => {
    expect(matchesSearch("rebálanceo", ["Rebalanceo y desvío"])).toBe(true);
  });

  it("needs every word, in any field and any order", () => {
    expect(matchesSearch("ter coste", ["Coste del TER"])).toBe(true);
    expect(matchesSearch("ter fifo", ["Coste del TER"])).toBe(false);
    expect(matchesSearch("ter fondo", ["TER", "Lo que cuesta un fondo"])).toBe(
      true,
    );
  });

  it("matches everything on an empty or blank query", () => {
    expect(matchesSearch("", ["x"])).toBe(true);
    expect(matchesSearch("   ", [])).toBe(true);
  });

  it("ignores missing fields", () => {
    expect(matchesSearch("isin", [null, undefined, "ISIN"])).toBe(true);
    expect(matchesSearch("isin", [null])).toBe(false);
  });
});

describe("filterBySearch", () => {
  it("keeps the order of the items it keeps", () => {
    const terms = [
      { term: "TWR", short: "Cómo lo han hecho los activos" },
      { term: "TER", short: "Lo que cuesta la gestión" },
      { term: "MWR / TIR", short: "Cómo lo ha hecho tu dinero" },
    ];
    expect(
      filterBySearch(terms, "como", (t) => [t.term, t.short]).map(
        (t) => t.term,
      ),
    ).toEqual(["TWR", "MWR / TIR"]);
  });
});
