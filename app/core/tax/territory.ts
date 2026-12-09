import type {
  AcquisitionCoefficientTable,
  RepurchaseAssetClass,
  RepurchaseRule,
  SavingsBaseTaxScale,
  SwapValuationRule,
  Territory,
} from "./config";

/**
 * A sale of `assetClass` that no repurchase rule covers, at a loss, followed by
 * a purchase of the same asset within `windowMonths`, is pointed out.
 * Informative only: it changes no figure.
 */
export interface UnlistedNoticeRule {
  readonly assetClass: RepurchaseAssetClass;
  readonly windowMonths: number;
}

/**
 * Dividends exempt up to `limit` euros a year. With `excludesCollectiveInvestment`,
 * those of a fund or ETF are never exempt.
 */
export interface DividendExemptionRule {
  readonly limit: string;
  readonly excludesCollectiveInvestment: boolean;
  readonly source: string;
}

/** Where a territory's rules are written, for the screens and the scripts that cite them. */
export interface TerritoryCitations {
  readonly repurchase: string;
  readonly incomeCarryforward: string;
  readonly gainsCarryforward: string;
}

/** Everything the tax engine reads that depends on the territory, and only that. */
export interface TerritoryRules {
  readonly citations: TerritoryCitations;
  readonly savingsScales: readonly SavingsBaseTaxScale[];
  readonly repurchase: readonly RepurchaseRule[];
  readonly swapValuation: readonly SwapValuationRule[];
  readonly lossCarryforwardYears: number;
  /**
   * Share of one savings pool's positive balance that the other pool's negative
   * balance may offset, as a decimal string. Zero keeps the pools apart.
   */
  readonly crossOffsetLimit: string;
  readonly dividendExemption: DividendExemptionRule | null;
  readonly unlistedNotice: UnlistedNoticeRule;
  /** Empty where the territory has no coefficients. */
  readonly acquisitionCoefficients: readonly AcquisitionCoefficientTable[];
}

/** Every year's table is the same in Bizkaia, Gipuzkoa and Álava; each keeps its own decree. */
const BASQUE_COEFFICIENTS_2021: Readonly<Record<number, string>> = {
  1994: "1.645",
  1995: "1.747",
  1996: "1.682",
  1997: "1.645",
  1998: "1.608",
  1999: "1.564",
  2000: "1.511",
  2001: "1.455",
  2002: "1.404",
  2003: "1.365",
  2004: "1.325",
  2005: "1.283",
  2006: "1.240",
  2007: "1.206",
  2008: "1.159",
  2009: "1.155",
  2010: "1.136",
  2011: "1.102",
  2012: "1.077",
  2013: "1.060",
  2014: "1.059",
  2015: "1.059",
  2016: "1.059",
  2017: "1.038",
  2018: "1.022",
  2019: "1.012",
  2020: "1.012",
  2021: "1.000",
};

const BASQUE_COEFFICIENTS_2022: Readonly<Record<number, string>> = {
  1994: "1.700",
  1995: "1.805",
  1996: "1.739",
  1997: "1.700",
  1998: "1.662",
  1999: "1.617",
  2000: "1.562",
  2001: "1.504",
  2002: "1.451",
  2003: "1.411",
  2004: "1.370",
  2005: "1.326",
  2006: "1.282",
  2007: "1.247",
  2008: "1.198",
  2009: "1.194",
  2010: "1.174",
  2011: "1.139",
  2012: "1.113",
  2013: "1.096",
  2014: "1.094",
  2015: "1.094",
  2016: "1.094",
  2017: "1.073",
  2018: "1.056",
  2019: "1.046",
  2020: "1.046",
  2021: "1.020",
  2022: "1.000",
};

const BASQUE_COEFFICIENTS_2023: Readonly<Record<number, string>> = {
  1994: "1.908",
  1995: "2.026",
  1996: "1.952",
  1997: "1.908",
  1998: "1.866",
  1999: "1.815",
  2000: "1.753",
  2001: "1.688",
  2002: "1.628",
  2003: "1.584",
  2004: "1.537",
  2005: "1.488",
  2006: "1.439",
  2007: "1.399",
  2008: "1.344",
  2009: "1.340",
  2010: "1.318",
  2011: "1.279",
  2012: "1.250",
  2013: "1.230",
  2014: "1.228",
  2015: "1.228",
  2016: "1.228",
  2017: "1.204",
  2018: "1.185",
  2019: "1.174",
  2020: "1.174",
  2021: "1.139",
  2022: "1.048",
  2023: "1.000",
};

const BASQUE_COEFFICIENTS_2024: Readonly<Record<number, string>> = {
  1994: "1.945",
  1995: "2.066",
  1996: "1.989",
  1997: "1.945",
  1998: "1.902",
  1999: "1.850",
  2000: "1.787",
  2001: "1.721",
  2002: "1.660",
  2003: "1.614",
  2004: "1.567",
  2005: "1.517",
  2006: "1.467",
  2007: "1.426",
  2008: "1.370",
  2009: "1.366",
  2010: "1.344",
  2011: "1.303",
  2012: "1.274",
  2013: "1.254",
  2014: "1.252",
  2015: "1.252",
  2016: "1.252",
  2017: "1.228",
  2018: "1.208",
  2019: "1.197",
  2020: "1.197",
  2021: "1.161",
  2022: "1.074",
  2023: "1.036",
  2024: "1.000",
};

const BASQUE_COEFFICIENTS_2025: Readonly<Record<number, string>> = {
  1994: "1.969",
  1995: "2.091",
  1996: "2.014",
  1997: "1.969",
  1998: "1.925",
  1999: "1.873",
  2000: "1.809",
  2001: "1.742",
  2002: "1.680",
  2003: "1.634",
  2004: "1.586",
  2005: "1.536",
  2006: "1.485",
  2007: "1.444",
  2008: "1.387",
  2009: "1.383",
  2010: "1.360",
  2011: "1.319",
  2012: "1.290",
  2013: "1.270",
  2014: "1.268",
  2015: "1.268",
  2016: "1.267",
  2017: "1.243",
  2018: "1.223",
  2019: "1.212",
  2020: "1.212",
  2021: "1.175",
  2022: "1.088",
  2023: "1.050",
  2024: "1.018",
  2025: "1.000",
};

const BASQUE_COEFFICIENTS_2026: Readonly<Record<number, string>> = {
  1994: "2.030",
  1995: "2.156",
  1996: "2.076",
  1997: "2.030",
  1998: "1.985",
  1999: "1.931",
  2000: "1.866",
  2001: "1.796",
  2002: "1.732",
  2003: "1.685",
  2004: "1.635",
  2005: "1.583",
  2006: "1.531",
  2007: "1.489",
  2008: "1.430",
  2009: "1.426",
  2010: "1.402",
  2011: "1.360",
  2012: "1.330",
  2013: "1.309",
  2014: "1.307",
  2015: "1.307",
  2016: "1.307",
  2017: "1.281",
  2018: "1.261",
  2019: "1.249",
  2020: "1.249",
  2021: "1.212",
  2022: "1.121",
  2023: "1.082",
  2024: "1.050",
  2025: "1.020",
  2026: "1.000",
};

const BASQUE_SCALE_UNTIL_2025 = [
  { from: "0", to: "2500", rate: "0.20" },
  { from: "2500", to: "10000", rate: "0.21" },
  { from: "10000", to: "15000", rate: "0.22" },
  { from: "15000", to: "30000", rate: "0.23" },
  { from: "30000", to: null, rate: "0.25" },
];

const BASQUE_SCALE_FROM_2026 = [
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

const TERRITORY_RULES = {
  bizkaia: {
    citations: {
      repurchase: "Art. 43 NF 13/2013",
      incomeCarryforward: "Art. 66.1.a NF 13/2013",
      gainsCarryforward: "Art. 66.1.b NF 13/2013",
    },
    savingsScales: [
      // Checked against the DFB's 2026 IRPF comparison, column "hasta 31 de diciembre de 2025".
      {
        year: 2025,
        source:
          "Art. 76 NF 13/2013 de Bizkaia, redacción anterior a la NF 2/2025, vigente hasta 31-12-2025",
        brackets: BASQUE_SCALE_UNTIL_2025,
      },
      // Checked against NF 13/2013 consolidated at 01/01/2026, art. 76.1, NF 2/2025 wording.
      {
        year: 2026,
        source:
          "Art. 76 NF 13/2013 de Bizkaia, redacción NF 2/2025, efectos 1-1-2026",
        brackets: BASQUE_SCALE_FROM_2026,
      },
    ],
    /**
     * Art. 43 NF 13/2013 de Bizkaia. Letter i is letter g's mechanics with
     * another homogeneity and another start: fungible crypto of the same type,
     * transmitted from 1 January 2025. A crypto sale before that day has no
     * rule and only its notice.
     */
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
    /**
     * NF 13/2013, consolidated at 01/01/2026, as given by Aritz: the value of
     * what is delivered is the greater of its market value and the gross value
     * of what is received (Art. 47.1.i, which NF 6/2025 does not modify and
     * which predates 2025), and that same value is the acquisition value of
     * what is received (Art. 45.1.a, real amount). Art. 47.1.p, introduced by
     * NF 6/2025 with effect from 1 January 2025 (Disposición Final Segunda,
     * Primero.Dos), values crypto-assets at market value, or the agreed price
     * if higher. The norm does not say "the greater" of the two legs in so
     * many words; it is a reasoned criterion, chosen so that one gain is not
     * taxed twice, and `swapPairValue` carries the reasoning.
     */
    swapValuation: [
      {
        from: null,
        to: null,
        source:
          "Arts. 47.1.i, 45.1 y 45.3 NF 13/2013 de Bizkaia; Art. 47.1.p, redacción de la NF 6/2025",
      },
    ],
    /** Art. 66 NF 13/2013 de Bizkaia — integración y compensación de rentas en la base imponible del ahorro (límite de cuatro años). */
    lossCarryforwardYears: 4,
    /** Art. 66.1 NF 13/2013 de Bizkaia: income and gains compensate only within their own pool. */
    crossOffsetLimit: "0",
    /**
     * Art. 9.24 NF 13/2013 de Bizkaia, over Art. 34.a and b. The exemption does
     * not reach shares bought in the two months before the payment when
     * homogeneous ones are sold in the two after; that is not applied.
     */
    dividendExemption: {
      limit: "1500",
      excludesCollectiveInvestment: true,
      source: "Art. 9.24 NF 13/2013 de Bizkaia",
    },
    /** Crypto before letter i: whether a one-year repurchase rule reached those sales is unsettled. */
    unlistedNotice: { assetClass: "fungible-crypto", windowMonths: 12 },
    acquisitionCoefficients: [
      {
        saleYear: 2021,
        source: "DF 108/2020 de Bizkaia, art. 1 (BOB 18/12/2020)",
        coefficients: BASQUE_COEFFICIENTS_2021,
      },
      {
        saleYear: 2022,
        source: "DF 150/2021 de Bizkaia, art. 1 (BOB n.º 236, 10/12/2021)",
        coefficients: BASQUE_COEFFICIENTS_2022,
      },
      {
        saleYear: 2023,
        source: "DF 141/2022 de Bizkaia, art. 1 (BOB n.º 234, 12/12/2022)",
        coefficients: BASQUE_COEFFICIENTS_2023,
      },
      {
        saleYear: 2024,
        source: "DF 178/2023 de Bizkaia, art. 1 (BOB n.º 232, 4/12/2023)",
        coefficients: BASQUE_COEFFICIENTS_2024,
      },
      {
        saleYear: 2025,
        source: "DF 125/2024 de Bizkaia, art. 1 (BOB n.º 241, 16/12/2024)",
        coefficients: BASQUE_COEFFICIENTS_2025,
      },
      {
        saleYear: 2026,
        source: "DF 115/2025 de Bizkaia, art. 1 (BOB n.º 239, 15/12/2025)",
        coefficients: BASQUE_COEFFICIENTS_2026,
      },
    ],
  },
  gipuzkoa: {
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
        brackets: BASQUE_SCALE_UNTIL_2025,
      },
      {
        year: 2026,
        source:
          "Art. 76.1 NF 3/2014 de Gipuzkoa, redacción NF 1/2025 (art. 13.Tres), efectos 1-1-2026",
        brackets: BASQUE_SCALE_FROM_2026,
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
    acquisitionCoefficients: [
      {
        saleYear: 2021,
        source: "DF 33/2020 de Gipuzkoa, art. 1 (BOG 28/12/2020)",
        coefficients: BASQUE_COEFFICIENTS_2021,
      },
      {
        saleYear: 2022,
        source: "DF 15/2021 de Gipuzkoa, DA 1.ª (BOG 30/12/2021)",
        coefficients: BASQUE_COEFFICIENTS_2022,
      },
      {
        saleYear: 2023,
        source: "DF 23/2022 de Gipuzkoa, DA 1.ª (BOG 28/12/2022)",
        coefficients: BASQUE_COEFFICIENTS_2023,
      },
      {
        saleYear: 2024,
        source: "DF 58/2023 de Gipuzkoa, DA 1.ª (BOG 29/12/2023)",
        coefficients: BASQUE_COEFFICIENTS_2024,
      },
      {
        saleYear: 2025,
        source: "DF 61/2024 de Gipuzkoa, DA 1.ª (BOG 30/12/2024)",
        coefficients: BASQUE_COEFFICIENTS_2025,
      },
      {
        saleYear: 2026,
        source: "DF 27/2025 de Gipuzkoa, DA 1.ª (BOG n.º 249, 30/12/2025)",
        coefficients: BASQUE_COEFFICIENTS_2026,
      },
    ],
  },
  alava: {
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
        brackets: BASQUE_SCALE_UNTIL_2025,
      },
      {
        year: 2026,
        source:
          "Art. 76.1 NF 33/2013 de Álava, redacción NF 3/2025 (art. 11.Cuatro), efectos 1-1-2026",
        brackets: BASQUE_SCALE_FROM_2026,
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
    acquisitionCoefficients: [
      {
        saleYear: 2021,
        source: "DF 1/2021 de Álava, art. 1 (BOTHA n.º 7, 20/1/2021)",
        coefficients: BASQUE_COEFFICIENTS_2021,
      },
      {
        saleYear: 2022,
        source: "DF 3/2022 de Álava, art. 1 (BOTHA n.º 8, 19/1/2022)",
        coefficients: BASQUE_COEFFICIENTS_2022,
      },
      {
        saleYear: 2023,
        source: "DF 1/2023 de Álava, art. 1 (BOTHA 2023)",
        coefficients: BASQUE_COEFFICIENTS_2023,
      },
      {
        saleYear: 2024,
        source: "DF 51/2023 de Álava, art. 1 (BOTHA n.º 150, 29/12/2023)",
        coefficients: BASQUE_COEFFICIENTS_2024,
      },
      {
        saleYear: 2025,
        source: "DF 27/2024 de Álava, art. 1 (BOTHA 30/12/2024)",
        coefficients: BASQUE_COEFFICIENTS_2025,
      },
      {
        saleYear: 2026,
        source: "DF 41/2025 de Álava, art. 1 (BOTHA n.º 146, 26/12/2025)",
        coefficients: BASQUE_COEFFICIENTS_2026,
      },
    ],
  },
  navarra: {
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
    /**
     * Art. 39.6.f: two months for listed securities. Letter g gives one year
     * to those not listed, which Quoin cannot tell apart, as in común. The
     * rule speaks only of securities: a crypto loss computes whole.
     */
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
      {
        from: null,
        to: null,
        source: "Art. 43.1.h DFLeg 4/2008 de Navarra",
      },
    ],
    lossCarryforwardYears: 4,
    crossOffsetLimit: "0.25",
    dividendExemption: null,
    unlistedNotice: { assetClass: "fungible-crypto", windowMonths: 12 },
    acquisitionCoefficients: [],
  },
  comun: {
    citations: {
      repurchase: "art. 33.5 LIRPF",
      incomeCarryforward: "art. 49.1.a LIRPF",
      gainsCarryforward: "art. 49.1.b LIRPF",
    },
    /**
     * Arts. 66.1 (state) and 76 (regional) LIRPF add up to one scale, the same
     * in every autonomous community. Ley 7/2024 added the 30% bracket from
     * 2025; no earlier scale is on file.
     */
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
    /**
     * Art. 33.5.f: two months for securities admitted to trading on a
     * regulated EEA market or an equivalent one (the US included, DGT
     * V0778-25). Letter g gives one year to those not admitted; Quoin does not
     * know the market a security trades on, so stocks and ETFs take letter f.
     * Crypto has no repurchase rule.
     */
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
    /** Art. 37.1.h LIRPF: a swap is valued at the greater of the two, DGT V0999-18. */
    swapValuation: [
      {
        from: null,
        to: null,
        source: "Art. 37.1.h Ley 35/2006 del IRPF; DGT V0999-18",
      },
    ],
    /** Art. 49.1.a and b LIRPF. */
    lossCarryforwardYears: 4,
    /** Art. 49.1.a and b LIRPF: up to 25% of the other pool's positive balance. */
    crossOffsetLimit: "0.25",
    dividendExemption: null,
    /** Whether art. 33.5.e reaches crypto rebought within a year is unsettled by the DGT. */
    unlistedNotice: { assetClass: "fungible-crypto", windowMonths: 12 },
    acquisitionCoefficients: [],
  },
} satisfies Record<Territory, TerritoryRules>;

export function territoryRules(territory: Territory): TerritoryRules {
  return TERRITORY_RULES[territory];
}
