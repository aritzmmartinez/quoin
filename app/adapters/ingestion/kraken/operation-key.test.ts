import { describe, expect, it } from "vitest";

import { operationKeyOf, type LedgerEvent } from "~/core/domain";

import { mapGroup } from "./map";
import type { KrakenRow } from "./row";

const AT_80K = { price: "80000", currency: "EUR" };

function row(over: Partial<KrakenRow>): KrakenRow {
  return {
    txid: "L1",
    refid: "R1",
    time: "2025-11-13 18:04:48",
    type: "deposit",
    aclass: "currency",
    subclass: "fiat",
    asset: "EUR",
    wallet: "spot / main",
    amount: "100",
    fee: "0",
    balance: "0",
    ...over,
  };
}

const events = (rows: KrakenRow[]): LedgerEvent[] =>
  mapGroup(rows, () => AT_80K).flatMap((item) =>
    item.kind === "domain" ? [item.event] : [],
  );

const keysOf = (rows: KrakenRow[]) =>
  events(rows).map((event) => operationKeyOf(event));

describe("operationKeyOf over what the Kraken mapper writes", () => {
  it("joins a reward's acquisition and its income, which carry no link", () => {
    const mapped = events([
      row({
        refid: "RTESTREWARD1",
        type: "reward",
        subclass: "crypto",
        asset: "BTC",
        amount: "0.0000057",
      }),
    ]);

    expect(mapped.map((event) => event.externalId)).toEqual([
      "RTESTREWARD1",
      "RTESTREWARD1:income",
    ]);
    expect(mapped.map((event) => event.linkId ?? null)).toEqual([null, null]);
    expect(new Set(mapped.map((event) => operationKeyOf(event)))).toEqual(
      new Set(["KRAKEN_CSV::RTESTREWARD1"]),
    );
  });

  it("joins the two legs of a swap by their link", () => {
    const keys = keysOf([
      row({
        refid: "RTESTSWAP1",
        type: "spend",
        subclass: "stable_coin",
        asset: "USDG",
        amount: "-150",
        amountusd: "-150",
      }),
      row({
        refid: "RTESTSWAP1",
        type: "receive",
        subclass: "crypto",
        asset: "BTC",
        amount: "0.003",
        amountusd: "149",
      }),
    ]);

    expect(keys).toEqual(["KRAKEN_CSV::RTESTSWAP1", "KRAKEN_CSV::RTESTSWAP1"]);
  });

  it("keeps a purchase against fiat apart from any other refid", () => {
    expect(
      keysOf([
        row({ refid: "RTESTBUY1", type: "spend", amount: "-150" }),
        row({
          refid: "RTESTBUY1",
          type: "receive",
          subclass: "crypto",
          asset: "BTC",
          amount: "0.003",
        }),
      ]),
    ).toEqual(["KRAKEN_CSV::RTESTBUY1"]);
  });
});
