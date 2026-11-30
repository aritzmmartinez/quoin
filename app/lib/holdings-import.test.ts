import { describe, expect, it } from "vitest";

import { holdingsDay, holdingsSignature } from "./holdings-import";

const line = (identity: string, weight: string, name = identity) => ({
  identity,
  identityKind: "TICKER",
  name,
  weight,
});

describe("holdingsSignature", () => {
  it("ignores the order of the lines and how a weight is written", () => {
    expect(
      holdingsSignature([line("AAA.US", "0.50"), line("BBB.GB", "0.25")]),
    ).toBe(holdingsSignature([line("BBB.GB", "0.250"), line("AAA.US", "0.5")]));
  });

  it("changes with a weight, a name or a line", () => {
    const base = holdingsSignature([line("AAA.US", "0.5")]);
    expect(holdingsSignature([line("AAA.US", "0.51")])).not.toBe(base);
    expect(holdingsSignature([line("AAA.US", "0.5", "Other")])).not.toBe(base);
    expect(
      holdingsSignature([line("AAA.US", "0.5"), line("BBB.GB", "0.1")]),
    ).not.toBe(base);
  });
});

describe("holdingsDay", () => {
  const today = "2026-11-30";

  it("stores a detected day the user kept as read from the file", () => {
    expect(
      holdingsDay({ detected: "2026-10-31", chosen: "2026-10-31", today }),
    ).toEqual({ ok: true, asOf: "2026-10-31", asOfInferred: false });
  });

  it("stores a day chosen by hand as read from the file, over the detected one", () => {
    expect(
      holdingsDay({ detected: "2026-10-31", chosen: "2026-11-15", today }),
    ).toEqual({ ok: true, asOf: "2026-11-15", asOfInferred: false });
    expect(holdingsDay({ detected: null, chosen: today, today })).toEqual({
      ok: true,
      asOf: today,
      asOfInferred: false,
    });
  });

  it("keeps today inferred while nobody confirms a day", () => {
    expect(holdingsDay({ detected: null, chosen: null, today })).toEqual({
      ok: true,
      asOf: today,
      asOfInferred: true,
    });
  });

  it("refuses a day after today and one that is no day", () => {
    expect(
      holdingsDay({ detected: null, chosen: "2026-12-01", today }),
    ).toEqual({ ok: false, reason: "future-day" });
    expect(
      holdingsDay({ detected: null, chosen: "2026-02-30", today }),
    ).toEqual({ ok: false, reason: "invalid-day" });
  });
});
