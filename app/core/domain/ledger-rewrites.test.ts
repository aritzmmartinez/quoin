import { describe, expect, it } from "vitest";

import {
  importRewrite,
  LEDGER_REWRITES,
  reconcileLedgerRows,
  type RewritableRow,
} from "./ledger-rewrites";

const interest = (taxWithheld?: string): RewritableRow => ({
  source: "TR_CSV",
  externalId: "tr-interest-1",
  type: "INTEREST",
  ...(taxWithheld === undefined ? {} : { taxWithheld }),
});

describe("the ledger rewrite registry", () => {
  it("declares exactly two rewrites: funding to in kind, and Trade Republic interest's withholding", () => {
    expect(
      LEDGER_REWRITES.map(({ field, types, sources }) => ({
        field,
        types,
        sources,
      })),
    ).toEqual([
      { field: "funding", types: "any", sources: "any" },
      { field: "taxWithheld", types: ["INTEREST"], sources: ["TR_CSV"] },
    ]);
  });

  it("reads a missing funding as cash and a missing withholding as zero", () => {
    const stored = { source: "TR_CSV", externalId: "b", type: "BUY" };
    expect(
      reconcileLedgerRows(stored, { ...stored, funding: "CASH" }, ["funding"]),
    ).toEqual({ kind: "join", patch: {} });
    expect(
      reconcileLedgerRows(stored, { ...stored, funding: "IN_KIND" }, [
        "funding",
      ]),
    ).toEqual({ kind: "join", patch: { funding: "IN_KIND" } });
    expect(importRewrite(interest(), interest("0.80"))).toEqual({
      taxWithheld: "0.80",
    });
  });

  it("does not take a withholding that is not a number", () => {
    expect(importRewrite(interest("0"), interest("n/a"))).toEqual({});
    expect(
      reconcileLedgerRows(interest("0"), interest("n/a"), ["taxWithheld"]),
    ).toEqual({ kind: "set-aside", fields: ["taxWithheld"] });
  });

  it("compares only the fields it is given", () => {
    expect(
      reconcileLedgerRows(
        { ...interest("0"), note: "a" } as RewritableRow,
        { ...interest("0.80"), note: "b" } as RewritableRow,
        ["taxWithheld"],
      ),
    ).toEqual({ kind: "join", patch: { taxWithheld: "0.80" } });
  });
});
