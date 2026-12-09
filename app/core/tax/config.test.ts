import { describe, expect, it } from "vitest";

import { Money } from "../domain";

import {
  acquisitionCoefficient,
  computeSavingsQuota,
  costUpdateFor,
  getTaxScale,
  jurisdictionOf,
} from "./config";

describe("jurisdictionOf", () => {
  it("puts the peninsula and the islands under régimen común, each in its own zone", () => {
    expect(jurisdictionOf("bizkaia")).toEqual({
      territory: "bizkaia",
      zone: "Europe/Madrid",
    });
    expect(jurisdictionOf("comun")).toEqual({
      territory: "comun",
      zone: "Europe/Madrid",
    });
    expect(jurisdictionOf("canarias")).toEqual({
      territory: "comun",
      zone: "Atlantic/Canary",
    });
  });

  it("gives each foral residence its own territory, in Madrid", () => {
    for (const residence of ["gipuzkoa", "alava", "navarra"] as const) {
      expect(jurisdictionOf(residence)).toEqual({
        territory: residence,
        zone: "Europe/Madrid",
      });
    }
  });
});

describe("acquisitionCoefficient", () => {
  const BIZKAIA = jurisdictionOf("bizkaia");
  const at = (iso: string) => new Date(iso);

  it("reads the table of the sale's year at the lot's year", () => {
    expect(
      acquisitionCoefficient(
        BIZKAIA,
        at("2026-03-02T10:00:00Z"),
        at("2025-06-02T10:00:00Z"),
      ),
    ).toBe("1.020");
    expect(
      acquisitionCoefficient(
        BIZKAIA,
        at("2025-03-02T10:00:00Z"),
        at("2024-06-02T10:00:00Z"),
      ),
    ).toBe("1.018");
    expect(
      acquisitionCoefficient(
        BIZKAIA,
        at("2026-03-02T10:00:00Z"),
        at("2026-01-02T10:00:00Z"),
      ),
    ).toBe("1.000");
  });

  it("gives every year before 1995 the 1994-and-earlier coefficient, and 31 December 1994 that of 1995", () => {
    const sale = at("2026-03-02T10:00:00Z");
    expect(
      acquisitionCoefficient(BIZKAIA, sale, at("1990-05-10T10:00:00Z")),
    ).toBe("2.030");
    expect(
      acquisitionCoefficient(BIZKAIA, sale, at("1994-12-30T10:00:00Z")),
    ).toBe("2.030");
    expect(
      acquisitionCoefficient(BIZKAIA, sale, at("1994-12-31T10:00:00Z")),
    ).toBe("2.156");
    expect(
      acquisitionCoefficient(BIZKAIA, sale, at("1994-12-30T23:30:00Z")),
    ).toBe("2.156");
  });

  it("reads both years in Madrid, not in UTC", () => {
    expect(
      acquisitionCoefficient(
        BIZKAIA,
        at("2025-12-31T23:30:00Z"),
        at("2024-12-31T23:30:00Z"),
      ),
    ).toBe("1.020");
  });

  it("has no coefficient for a year with no table, nor where the territory has none", () => {
    expect(
      acquisitionCoefficient(
        BIZKAIA,
        at("2027-03-02T10:00:00Z"),
        at("2025-06-02T10:00:00Z"),
      ),
    ).toBeNull();
    expect(
      acquisitionCoefficient(
        jurisdictionOf("navarra"),
        at("2026-03-02T10:00:00Z"),
        at("2020-06-02T10:00:00Z"),
      ),
    ).toBeNull();
    expect(costUpdateFor("bizkaia", 2027)).toEqual({
      saleYear: 2027,
      source: null,
    });
    expect(costUpdateFor("bizkaia", 2020)).toEqual({
      saleYear: 2020,
      source: null,
    });
    expect(costUpdateFor("bizkaia", 2021)?.source).toBe(
      "DF 108/2020 de Bizkaia, art. 1 (BOB 18/12/2020)",
    );
    expect(costUpdateFor("navarra", 2026)).toBeNull();
    expect(costUpdateFor("comun", 2026)).toBeNull();
  });
});

describe("getTaxScale", () => {
  it("finds the 2026 Bizkaia scale", () => {
    const scale = getTaxScale("bizkaia", 2026);
    expect(scale?.year).toBe(2026);
    expect(scale?.brackets).toHaveLength(9);
  });

  it("finds the 2025 Bizkaia scale, the wording before NF 2/2025", () => {
    const scale = getTaxScale("bizkaia", 2025);
    expect(scale?.year).toBe(2025);
    expect(scale?.source).toMatch(/anterior a la NF 2\/2025/);
  });

  it("keeps the NF 2/2025 scale in force after 2026: it has no end date", () => {
    expect(getTaxScale("bizkaia", 2027)?.year).toBe(2026);
  });

  it("returns null for a year before the first scale on file", () => {
    expect(getTaxScale("bizkaia", 2024)).toBeNull();
    expect(getTaxScale("comun", 2024)).toBeNull();
  });

  it("taxes régimen común from 2025 at 19% up to 6000 and 30% above 300000", () => {
    const scale = getTaxScale("comun", 2026)!;
    expect(scale.year).toBe(2025);
    expect(
      computeSavingsQuota(Money.fromString("6000"), scale).toString(),
    ).toBe("1140");
    expect(
      computeSavingsQuota(Money.fromString("310000"), scale).toString(),
    ).toBe("74880");
  });
});

describe("computeSavingsQuota", () => {
  const scale2026 = getTaxScale("bizkaia", 2026)!;

  it("charges nothing on a zero or negative base", () => {
    expect(computeSavingsQuota(Money.zero(), scale2026).toString()).toBe("0");
    expect(
      computeSavingsQuota(Money.fromString("-500"), scale2026).toString(),
    ).toBe("0");
  });

  it("applies only the first bracket's rate below its ceiling", () => {
    expect(
      computeSavingsQuota(Money.fromString("5000"), scale2026).toString(),
    ).toBe("950"); // 5000 * 0.19
  });

  it("keeps a boundary value fully inside the lower bracket", () => {
    expect(
      computeSavingsQuota(Money.fromString("7500"), scale2026).toString(),
    ).toBe("1425"); // 7500 * 0.19
  });

  it("applies each bracket's rate only to the slice within it", () => {
    expect(
      computeSavingsQuota(Money.fromString("20000"), scale2026).toString(),
    ).toBe("4025");
  });

  it("taxes everything above the top threshold at the top marginal rate", () => {
    expect(
      computeSavingsQuota(Money.fromString("300000"), scale2026).toString(),
    ).toBe("77025");
    expect(
      computeSavingsQuota(Money.fromString("310000"), scale2026).toString(),
    ).toBe("79825"); // 77025 + 10000 * 0.28
  });
});
