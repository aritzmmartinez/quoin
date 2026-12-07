import { describe, expect, it } from "vitest";

import { territoryRules } from "./territory";

/** The decrees' tables, typed again from them: ventas de 2025 and de 2026, by year of purchase from 1994. */
const SALES_2021 = [
  "1.645",
  "1.747",
  "1.682",
  "1.645",
  "1.608",
  "1.564",
  "1.511",
  "1.455",
  "1.404",
  "1.365",
  "1.325",
  "1.283",
  "1.240",
  "1.206",
  "1.159",
  "1.155",
  "1.136",
  "1.102",
  "1.077",
  "1.060",
  "1.059",
  "1.059",
  "1.059",
  "1.038",
  "1.022",
  "1.012",
  "1.012",
  "1.000",
];
const SALES_2022 = [
  "1.700",
  "1.805",
  "1.739",
  "1.700",
  "1.662",
  "1.617",
  "1.562",
  "1.504",
  "1.451",
  "1.411",
  "1.370",
  "1.326",
  "1.282",
  "1.247",
  "1.198",
  "1.194",
  "1.174",
  "1.139",
  "1.113",
  "1.096",
  "1.094",
  "1.094",
  "1.094",
  "1.073",
  "1.056",
  "1.046",
  "1.046",
  "1.020",
  "1.000",
];
const SALES_2023 = [
  "1.908",
  "2.026",
  "1.952",
  "1.908",
  "1.866",
  "1.815",
  "1.753",
  "1.688",
  "1.628",
  "1.584",
  "1.537",
  "1.488",
  "1.439",
  "1.399",
  "1.344",
  "1.340",
  "1.318",
  "1.279",
  "1.250",
  "1.230",
  "1.228",
  "1.228",
  "1.228",
  "1.204",
  "1.185",
  "1.174",
  "1.174",
  "1.139",
  "1.048",
  "1.000",
];
const SALES_2024 = [
  "1.945",
  "2.066",
  "1.989",
  "1.945",
  "1.902",
  "1.850",
  "1.787",
  "1.721",
  "1.660",
  "1.614",
  "1.567",
  "1.517",
  "1.467",
  "1.426",
  "1.370",
  "1.366",
  "1.344",
  "1.303",
  "1.274",
  "1.254",
  "1.252",
  "1.252",
  "1.252",
  "1.228",
  "1.208",
  "1.197",
  "1.197",
  "1.161",
  "1.074",
  "1.036",
  "1.000",
];
const SALES_2025 = [
  "1.969",
  "2.091",
  "2.014",
  "1.969",
  "1.925",
  "1.873",
  "1.809",
  "1.742",
  "1.680",
  "1.634",
  "1.586",
  "1.536",
  "1.485",
  "1.444",
  "1.387",
  "1.383",
  "1.360",
  "1.319",
  "1.290",
  "1.270",
  "1.268",
  "1.268",
  "1.267",
  "1.243",
  "1.223",
  "1.212",
  "1.212",
  "1.175",
  "1.088",
  "1.050",
  "1.018",
  "1.000",
];
const SALES_2026 = [
  "2.030",
  "2.156",
  "2.076",
  "2.030",
  "1.985",
  "1.931",
  "1.866",
  "1.796",
  "1.732",
  "1.685",
  "1.635",
  "1.583",
  "1.531",
  "1.489",
  "1.430",
  "1.426",
  "1.402",
  "1.360",
  "1.330",
  "1.309",
  "1.307",
  "1.307",
  "1.307",
  "1.281",
  "1.261",
  "1.249",
  "1.249",
  "1.212",
  "1.121",
  "1.082",
  "1.050",
  "1.020",
  "1.000",
];
const byYear = (column: string[]) =>
  Object.fromEntries(column.map((c, i) => [1994 + i, c]));

const tables = (...sources: string[]) =>
  [SALES_2021, SALES_2022, SALES_2023, SALES_2024, SALES_2025, SALES_2026].map(
    (column, i) => ({
      saleYear: 2021 + i,
      source: sources[i],
      coefficients: byYear(column),
    }),
  );

const BASQUE_UNTIL_2025 = [
  { from: "0", to: "2500", rate: "0.20" },
  { from: "2500", to: "10000", rate: "0.21" },
  { from: "10000", to: "15000", rate: "0.22" },
  { from: "15000", to: "30000", rate: "0.23" },
  { from: "30000", to: null, rate: "0.25" },
];
const BASQUE_FROM_2026 = [
  { from: "0", to: "7500", rate: "0.19" },
  { from: "7500", to: "15000", rate: "0.20" },
  { from: "15000", to: "30000", rate: "0.22" },
  { from: "30000", to: "50000", rate: "0.24" },
  { from: "50000", to: "90000", rate: "0.255" },
  { from: "90000", to: "120000", rate: "0.26" },
  { from: "120000", to: "240000", rate: "0.265" },
  { from: "240000", to: "300000", rate: "0.27" },
  { from: "300000", to: null, rate: "0.28" },
];

describe("territoryRules", () => {
  it("pins every Bizkaia value, so a change to one is deliberate", () => {
    expect(territoryRules("bizkaia")).toEqual({
      citations: {
        repurchase: "Art. 43 NF 13/2013",
        incomeCarryforward: "Art. 66.1.a NF 13/2013",
        gainsCarryforward: "Art. 66.1.b NF 13/2013",
      },
      savingsScales: [
        {
          year: 2025,
          source:
            "Art. 76 NF 13/2013 de Bizkaia, redacción anterior a la NF 2/2025, vigente hasta 31-12-2025",
          brackets: [
            { from: "0", to: "2500", rate: "0.20" },
            { from: "2500", to: "10000", rate: "0.21" },
            { from: "10000", to: "15000", rate: "0.22" },
            { from: "15000", to: "30000", rate: "0.23" },
            { from: "30000", to: null, rate: "0.25" },
          ],
        },
        {
          year: 2026,
          source:
            "Art. 76 NF 13/2013 de Bizkaia, redacción NF 2/2025, efectos 1-1-2026",
          brackets: [
            { from: "0", to: "7500", rate: "0.19" },
            { from: "7500", to: "15000", rate: "0.20" },
            { from: "15000", to: "30000", rate: "0.22" },
            { from: "30000", to: "50000", rate: "0.24" },
            { from: "50000", to: "90000", rate: "0.255" },
            { from: "90000", to: "120000", rate: "0.26" },
            { from: "120000", to: "240000", rate: "0.265" },
            { from: "240000", to: "300000", rate: "0.27" },
            { from: "300000", to: null, rate: "0.28" },
          ],
        },
      ],
      repurchase: [
        {
          assetClass: "listed-security",
          windowMonths: 2,
          homogeneity: "instrument",
          acquisitions: "all",
          from: null,
          to: null,
          source: "Art. 43.g NF 13/2013 de Bizkaia",
        },
        {
          assetClass: "fungible-crypto",
          windowMonths: 2,
          homogeneity: "instrument",
          acquisitions: "all",
          from: "2025-01-01",
          to: null,
          source:
            "Art. 43.i NF 13/2013, redacción de la NF 6/2025, de 12 de diciembre (BOB 15/12/2025)",
        },
      ],
      swapValuation: [
        {
          from: null,
          to: null,
          source:
            "Arts. 47.1.i, 45.1 y 45.3 NF 13/2013 de Bizkaia; Art. 47.1.p, redacción de la NF 6/2025",
        },
      ],
      lossCarryforwardYears: 4,
      crossOffsetLimit: "0",
      dividendExemption: {
        limit: "1500",
        excludesCollectiveInvestment: true,
        source: "Art. 9.24 NF 13/2013 de Bizkaia",
      },
      unlistedNotice: { assetClass: "fungible-crypto", windowMonths: 12 },
      acquisitionCoefficients: tables(
        "DF 108/2020 de Bizkaia, art. 1 (BOB 18/12/2020)",
        "DF 150/2021 de Bizkaia, art. 1 (BOB n.º 236, 10/12/2021)",
        "DF 141/2022 de Bizkaia, art. 1 (BOB n.º 234, 12/12/2022)",
        "DF 178/2023 de Bizkaia, art. 1 (BOB n.º 232, 4/12/2023)",
        "DF 125/2024 de Bizkaia, art. 1 (BOB n.º 241, 16/12/2024)",
        "DF 115/2025 de Bizkaia, art. 1 (BOB n.º 239, 15/12/2025)",
      ),
    });
  });

  it("pins every régimen común value, so a change to one is deliberate", () => {
    expect(territoryRules("comun")).toEqual({
      citations: {
        repurchase: "art. 33.5 LIRPF",
        incomeCarryforward: "art. 49.1.a LIRPF",
        gainsCarryforward: "art. 49.1.b LIRPF",
      },
      savingsScales: [
        {
          year: 2025,
          source:
            "Arts. 66.1 y 76 Ley 35/2006 del IRPF, redacción de la Ley 7/2024, efectos 1-1-2025",
          brackets: [
            { from: "0", to: "6000", rate: "0.19" },
            { from: "6000", to: "50000", rate: "0.21" },
            { from: "50000", to: "200000", rate: "0.23" },
            { from: "200000", to: "300000", rate: "0.27" },
            { from: "300000", to: null, rate: "0.30" },
          ],
        },
      ],
      repurchase: [
        {
          assetClass: "listed-security",
          windowMonths: 2,
          homogeneity: "instrument",
          acquisitions: "all",
          from: null,
          to: null,
          source: "Art. 33.5.f Ley 35/2006 del IRPF",
        },
      ],
      swapValuation: [
        {
          from: null,
          to: null,
          source: "Art. 37.1.h Ley 35/2006 del IRPF; DGT V0999-18",
        },
      ],
      lossCarryforwardYears: 4,
      crossOffsetLimit: "0.25",
      dividendExemption: null,
      unlistedNotice: { assetClass: "fungible-crypto", windowMonths: 12 },
      acquisitionCoefficients: [],
    });
  });

  it("pins every Gipuzkoa value, so a change to one is deliberate", () => {
    expect(territoryRules("gipuzkoa")).toEqual({
      citations: {
        repurchase: "Art. 43 NF 3/2014",
        incomeCarryforward: "Art. 66 NF 3/2014",
        gainsCarryforward: "Art. 66 NF 3/2014",
      },
      savingsScales: [
        {
          year: 2025,
          source:
            "Art. 76 NF 3/2014 de Gipuzkoa, redacción anterior a la NF 1/2025, vigente hasta 31-12-2025",
          brackets: BASQUE_UNTIL_2025,
        },
        {
          year: 2026,
          source:
            "Art. 76.1 NF 3/2014 de Gipuzkoa, redacción NF 1/2025 (art. 13.Tres), efectos 1-1-2026",
          brackets: BASQUE_FROM_2026,
        },
      ],
      repurchase: [
        {
          assetClass: "listed-security",
          windowMonths: 2,
          homogeneity: "instrument",
          acquisitions: "all",
          from: null,
          to: null,
          source: "Art. 43.g NF 3/2014 de Gipuzkoa",
        },
        {
          assetClass: "fungible-crypto",
          windowMonths: 2,
          homogeneity: "instrument",
          acquisitions: "all",
          from: "2025-01-01",
          to: null,
          source: "Art. 43.i NF 3/2014, redacción de la NF 2/2025 de Gipuzkoa",
        },
      ],
      swapValuation: [
        {
          from: null,
          to: null,
          source:
            "Art. 47.1 NF 3/2014 de Gipuzkoa; Art. 47.1.e, efectos 1-1-2025",
        },
      ],
      lossCarryforwardYears: 4,
      crossOffsetLimit: "0",
      dividendExemption: {
        limit: "1500",
        excludesCollectiveInvestment: true,
        source: "Art. 9.24 NF 3/2014 de Gipuzkoa",
      },
      unlistedNotice: { assetClass: "fungible-crypto", windowMonths: 12 },
      acquisitionCoefficients: tables(
        "DF 33/2020 de Gipuzkoa, art. 1 (BOG 28/12/2020)",
        "DF 15/2021 de Gipuzkoa, DA 1.ª (BOG 30/12/2021)",
        "DF 23/2022 de Gipuzkoa, DA 1.ª (BOG 28/12/2022)",
        "DF 58/2023 de Gipuzkoa, DA 1.ª (BOG 29/12/2023)",
        "DF 61/2024 de Gipuzkoa, DA 1.ª (BOG 30/12/2024)",
        "DF 27/2025 de Gipuzkoa, DA 1.ª (BOG n.º 249, 30/12/2025)",
      ),
    });
  });

  it("pins every Álava value, so a change to one is deliberate", () => {
    expect(territoryRules("alava")).toEqual({
      citations: {
        repurchase: "Art. 43 NF 33/2013",
        incomeCarryforward: "Art. 66 NF 33/2013",
        gainsCarryforward: "Art. 66 NF 33/2013",
      },
      savingsScales: [
        {
          year: 2025,
          source:
            "Art. 76 NF 33/2013 de Álava, redacción original (BOTHA n.º 140, 9/12/2013), vigente hasta 31-12-2025",
          brackets: BASQUE_UNTIL_2025,
        },
        {
          year: 2026,
          source:
            "Art. 76.1 NF 33/2013 de Álava, redacción NF 3/2025 (art. 11.Cuatro), efectos 1-1-2026",
          brackets: BASQUE_FROM_2026,
        },
      ],
      repurchase: [
        {
          assetClass: "listed-security",
          windowMonths: 2,
          homogeneity: "instrument",
          acquisitions: "all",
          from: null,
          to: null,
          source: "Art. 43.g NF 33/2013 de Álava",
        },
        {
          assetClass: "fungible-crypto",
          windowMonths: 2,
          homogeneity: "instrument",
          acquisitions: "all",
          from: "2025-01-01",
          to: null,
          source: "Art. 43.i NF 33/2013, redacción de la NF 21/2025 de Álava",
        },
      ],
      swapValuation: [
        {
          from: null,
          to: null,
          source:
            "Art. 47.1.i NF 33/2013 de Álava; Art. 47.1.p, efectos 1-1-2025",
        },
      ],
      lossCarryforwardYears: 4,
      crossOffsetLimit: "0",
      dividendExemption: {
        limit: "1500",
        excludesCollectiveInvestment: true,
        source: "Art. 9.24 NF 33/2013 de Álava",
      },
      unlistedNotice: { assetClass: "fungible-crypto", windowMonths: 12 },
      acquisitionCoefficients: tables(
        "DF 1/2021 de Álava, art. 1 (BOTHA n.º 7, 20/1/2021)",
        "DF 3/2022 de Álava, art. 1 (BOTHA n.º 8, 19/1/2022)",
        "DF 1/2023 de Álava, art. 1 (BOTHA 2023)",
        "DF 51/2023 de Álava, art. 1 (BOTHA n.º 150, 29/12/2023)",
        "DF 27/2024 de Álava, art. 1 (BOTHA 30/12/2024)",
        "DF 41/2025 de Álava, art. 1 (BOTHA n.º 146, 26/12/2025)",
      ),
    });
  });

  it("pins every Navarra value, so a change to one is deliberate", () => {
    expect(territoryRules("navarra")).toEqual({
      citations: {
        repurchase: "Art. 39.6 DFLeg 4/2008",
        incomeCarryforward: "Art. 54.2 y 54.3 DFLeg 4/2008",
        gainsCarryforward: "Art. 54.2 y 54.3 DFLeg 4/2008",
      },
      savingsScales: [
        {
          year: 2025,
          source:
            "Art. 60 TR LF IRPF de Navarra (DFLeg 4/2008), redacción de la LF 36/2022",
          brackets: [
            { from: "0", to: "6000", rate: "0.20" },
            { from: "6000", to: "10000", rate: "0.22" },
            { from: "10000", to: "15000", rate: "0.24" },
            { from: "15000", to: "200000", rate: "0.26" },
            { from: "200000", to: "300000", rate: "0.27" },
            { from: "300000", to: null, rate: "0.28" },
          ],
        },
      ],
      repurchase: [
        {
          assetClass: "listed-security",
          windowMonths: 2,
          homogeneity: "instrument",
          acquisitions: "all",
          from: null,
          to: null,
          source: "Art. 39.6.f DFLeg 4/2008 de Navarra",
        },
      ],
      swapValuation: [
        { from: null, to: null, source: "Art. 43.1.h DFLeg 4/2008 de Navarra" },
      ],
      lossCarryforwardYears: 4,
      crossOffsetLimit: "0.25",
      dividendExemption: null,
      unlistedNotice: { assetClass: "fungible-crypto", windowMonths: 12 },
      acquisitionCoefficients: [],
    });
  });
});
