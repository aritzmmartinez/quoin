import { describe, expect, it } from "vitest";

import { cleanHoldingName } from "./holding-name";

describe("cleanHoldingName", () => {
  it.each([
    ["TESLA INC USD 0.001", "Tesla Inc"],
    ["SIEMENS AG NPV", "Siemens AG"],
    ["ABB LTD CHF 0.12", "ABB Ltd"],
    ["EMERSON EL COM USD0.50", "Emerson EL"],
    ["MCDONALD'S CORP", "McDonald's Corp"],
    ["AT&T INC", "AT&T Inc"],
    ["3M CO", "3M Co"],
    ["SK HYNIX INC", "SK Hynix Inc"],
    [
      "TAIWAN SEMICONDUCTOR MANUFACTURING CO LTD",
      "Taiwan Semiconductor Manufacturing Co Ltd",
    ],
    ["ASML HOLDING NV", "ASML Holding NV"],
    ["IBM", "IBM"],
    ["COCA-COLA CO", "Coca-Cola Co"],
    ["ALPHABET INC CLASS A", "Alphabet Inc"],
  ])("%s → %s", (raw, clean) => {
    expect(cleanHoldingName(raw)).toBe(clean);
  });

  it("leaves a name that already has lowercase alone, tails aside", () => {
    expect(cleanHoldingName("Nestlé SA")).toBe("Nestlé SA");
    expect(cleanHoldingName("Apple Inc USD 0.00001")).toBe("Apple Inc");
  });

  it("never strips a name down to nothing", () => {
    expect(cleanHoldingName("NPV")).toBe("NPV");
  });
});
