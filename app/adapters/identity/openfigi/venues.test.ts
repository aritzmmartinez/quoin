import { describe, expect, it } from "vitest";

import { fromExchangeCode, toExchangeCode, venueOf } from "./venues";

describe("venueOf", () => {
  it("reads the venue the holdings parser appended", () => {
    expect(venueOf("NVDA.US")).toBe("US");
    expect(venueOf("2330.TW")).toBe("TW");
  });

  it("takes only the last segment, since tickers carry their own dots", () => {
    expect(venueOf("BRK.B.US")).toBe("US");
  });

  it("has nothing to say about an unqualified value", () => {
    expect(venueOf("NVDA")).toBeNull();
    expect(venueOf("NVDA.")).toBeNull();
  });
});

describe("toExchangeCode", () => {
  it("bridges ISO to Bloomberg where they differ", () => {
    expect(toExchangeCode("TW")).toBe("TT");
    expect(toExchangeCode("JP")).toBe("JT");
    expect(toExchangeCode("KR")).toBe("KS");
    expect(toExchangeCode("GB")).toBe("LN");
    expect(toExchangeCode("DE")).toBe("GR");
  });

  it("passes through the few that coincide", () => {
    expect(toExchangeCode("US")).toBe("US");
    expect(toExchangeCode("HK")).toBe("HK");
  });

  it("returns null for anything unlisted, which means no filtering", () => {
    expect(toExchangeCode("ZZ")).toBeNull();
    expect(toExchangeCode(null)).toBeNull();
    expect(toExchangeCode("")).toBeNull();
  });
});

describe("fromExchangeCode", () => {
  it("inverts every entry of the table, and only those", () => {
    const inverted: Record<string, string> = {
      US: "US",
      CT: "CA",
      LN: "GB",
      GR: "DE",
      FP: "FR",
      SM: "ES",
      IM: "IT",
      NA: "NL",
      BB: "BE",
      PL: "PT",
      AV: "AT",
      ID: "IE",
      SW: "CH",
      SS: "SE",
      NO: "NO",
      DC: "DK",
      FH: "FI",
      JT: "JP",
      HK: "HK",
      TT: "TW",
      KS: "KR",
      SP: "SG",
      AU: "AU",
      NZ: "NZ",
      IN: "IN",
      CH: "CN",
      TB: "TH",
      MK: "MY",
      IJ: "ID",
      PM: "PH",
      BZ: "BR",
      MM: "MX",
      SJ: "ZA",
      TI: "TR",
      PW: "PL",
      IT: "IL",
      GA: "GR",
      HB: "HU",
      CP: "CZ",
      DU: "AE",
      AB: "SA",
      QD: "QA",
      CI: "CL",
      CX: "CO",
      PE: "PE",
    };
    for (const [exchange, iso] of Object.entries(inverted)) {
      expect(fromExchangeCode(exchange)).toBe(iso);
      expect(toExchangeCode(iso)).toBe(exchange);
    }
    expect(fromExchangeCode("UN")).toBeNull();
    expect(fromExchangeCode("ES")).toBeNull();
  });
});
