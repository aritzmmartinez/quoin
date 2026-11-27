import { describe, expect, it } from "vitest";

import { es } from "~/lib";

import { instrumentKindLabel } from "./instrument-label";

describe("instrumentKindLabel", () => {
  it("names a stock or a crypto by its type alone", () => {
    expect(instrumentKindLabel(es, { type: "STOCK", exposureKind: null })).toBe(
      "Acción",
    );
    expect(
      instrumentKindLabel(es, { type: "CRYPTO", exposureKind: "CRYPTO" }),
    ).toBe("Cripto");
  });

  it("adds a fund's category", () => {
    expect(
      instrumentKindLabel(es, { type: "ETF", exposureKind: "EQUITY_FUND" }),
    ).toBe("ETF · Fondo de renta variable");
  });

  it("says an unclassified fund is unclassified", () => {
    expect(instrumentKindLabel(es, { type: "ETF", exposureKind: null })).toBe(
      "ETF · Sin clasificar",
    );
  });
});
