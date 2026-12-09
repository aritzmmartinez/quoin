import { describe, expect, it } from "vitest";

import type { LedgerEvent, TradeEvent } from "../domain";

import { fiscalYearOf } from "../calendar";
import {
  computeTaxHistory,
  computeTaxLots,
  taxYearOf,
  type TaxOptions,
} from "./tax-lots";

const MADRID = "Europe/Madrid";

let seq = 0;

function trade(
  type: "BUY" | "SELL",
  instrumentId: string,
  quantity: string,
  grossAmount: string,
  opts: { fees?: string; ts?: string } = {},
): TradeEvent {
  return {
    id: `evt-${seq++}`,
    ts: new Date(opts.ts ?? "2025-01-01"),
    type,
    instrumentId,
    quantity,
    price: "0",
    grossAmount,
    fees: opts.fees ?? "0",
    currency: "EUR",
    account: "test",
    source: "TEST",
  };
}

function options(
  events: readonly LedgerEvent[],
  crypto: string[] = [],
): TaxOptions {
  return {
    territory: "bizkaia",
    zone: MADRID,
    assetClasses: new Map(
      events.flatMap((e) =>
        "instrumentId" in e
          ? [
              [
                e.instrumentId,
                crypto.includes(e.instrumentId)
                  ? "fungible-crypto"
                  : "listed-security",
              ] as const,
            ]
          : [],
      ),
    ),
  };
}

function year(events: TradeEvent[], y: number, crypto: string[] = []) {
  return computeTaxLots(events, y, options(events, crypto));
}

describe("fiscalYearOf", () => {
  it("uses the calendar year in Madrid time, not UTC's", () => {
    expect(fiscalYearOf(new Date("2025-12-31T23:30:00Z"), MADRID)).toBe(2026);
    expect(fiscalYearOf(new Date("2025-12-31T20:00:00Z"), MADRID)).toBe(2025);
  });
});

describe("computeTaxLots", () => {
  it("reports an empty year when nothing was sold in it", () => {
    const result = year(
      [trade("BUY", "X", "10", "1000", { ts: "2025-01-01" })],
      2025,
    );
    expect(result.gains).toEqual([]);
    expect(result.integrations).toEqual([]);
    expect(result.pending).toEqual([]);
    expect(result.computableNet).toBe("0");
  });

  it("nets a plain gain for the year of the sale", () => {
    const result = year(
      [
        trade("BUY", "X", "10", "1000", { ts: "2025-01-01" }),
        trade("SELL", "X", "10", "1200", { ts: "2025-06-01" }),
      ],
      2025,
    );

    expect(result.gains).toHaveLength(1);
    const gain = result.gains[0]!;
    expect(gain.realizedPnL).toBe("200");
    expect(gain.computablePnL).toBe("200");
    expect(gain.washSale).toBeNull();
    expect(gain.lots).toHaveLength(1);
    expect(result.computableNet).toBe("200");
  });

  it("only counts a sale in the fiscal year it falls in", () => {
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2024-01-01" }),
      trade("SELL", "X", "5", "600", { ts: "2025-06-01" }),
      trade("SELL", "X", "5", "700", { ts: "2026-06-01" }),
    ];

    expect(year(events, 2025).gains).toHaveLength(1);
    expect(year(events, 2026).gains).toHaveLength(1);
    expect(year(events, 2024).gains).toHaveLength(0);
  });

  it("allows a loss with no repurchase in window", () => {
    const result = year(
      [
        trade("BUY", "X", "10", "1000", { ts: "2025-01-01" }),
        trade("SELL", "X", "10", "700", { ts: "2025-06-01" }),
      ],
      2025,
    );

    expect(result.gains[0]!.washSale).toBeNull();
    expect(result.computableNet).toBe("-300");
  });

  it("a gain with a repurchase in window is never affected", () => {
    const sell = trade("SELL", "X", "10", "1300", { ts: "2025-06-01" });
    const result = year(
      [
        trade("BUY", "X", "10", "1000", { ts: "2025-01-01" }),
        sell,
        trade("BUY", "X", "10", "1250", { ts: "2025-06-10" }),
        trade("BUY", "X", "10", "1250", { ts: "2025-05-20" }),
      ],
      2025,
    );

    const gain = result.gains[0]!;
    expect(gain.computablePnL).toBe("300");
    expect(gain.nonComputable).toBe("0");
    expect(gain.washSale).toBeNull();
    expect(result.computableNet).toBe("300");
  });

  it("defers the whole loss on a full repurchase and keeps it pending on the new units", () => {
    const sell = trade("SELL", "X", "10", "700", { ts: "2025-06-01" }); // -300
    const rebuy = trade("BUY", "X", "10", "750", { ts: "2025-07-01" });
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2025-01-01" }),
      sell,
      rebuy,
    ];

    const result = year(events, 2025);
    const gain = result.gains[0]!;
    expect(gain.realizedPnL).toBe("-300");
    expect(gain.nonComputable).toBe("-300");
    expect(gain.computablePnL).toBe("0");
    expect(gain.washSale?.recipients).toEqual([
      {
        buyEventId: rebuy.id,
        acquiredAt: rebuy.ts,
        quantity: "10",
        deferredLoss: "-300",
      },
    ]);
    expect(result.computableNet).toBe("0");
    expect(result.pending).toEqual([
      {
        buyEventId: rebuy.id,
        acquiredAt: rebuy.ts,
        instrumentId: "X",
        pieces: [{ originEventId: sell.id, amount: "-300" }],
      },
    ]);
  });

  it("V1117-21: only the share repurchased is deferred", () => {
    const sell = trade("SELL", "X", "3008", "24064", { ts: "2025-03-01" }); // -6557.44: cost 30080 × 1.018
    const events = [
      trade("BUY", "X", "3008", "30080", { ts: "2024-01-15" }),
      sell,
      trade("BUY", "X", "2000", "16500", { ts: "2025-04-01" }),
    ];

    const gain = year(events, 2025).gains[0]!;
    expect(gain.nonComputable).toBe("-4360");
    expect(gain.computablePnL).toBe("-2197.44"); // the loss on 1,008 units
    expect(year(events, 2025).computableNet).toBe("-2197.44");
  });

  it("a sale at a gain with no repurchase integrates the deferred loss its units carry, in its own year", () => {
    const sell = trade("SELL", "X", "10", "700", { ts: "2025-06-01" }); // -300
    const rebuy = trade("BUY", "X", "10", "750", { ts: "2025-07-01" });
    const final = trade("SELL", "X", "10", "800", { ts: "2026-06-01" }); // +35: cost 750 × 1.020
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2025-01-01" }),
      sell,
      rebuy,
      final,
    ];

    const y2026 = year(events, 2026);
    expect(y2026.gains[0]!.computablePnL).toBe("35");
    expect(y2026.integrations).toEqual([
      {
        originEventId: sell.id,
        originTs: sell.ts,
        integratedByEventId: final.id,
        ts: final.ts,
        instrumentId: "X",
        amount: "-300",
      },
    ]);
    expect(y2026.computableNet).toBe("-265");
    expect(y2026.pending).toEqual([]);
  });

  it("V1403-21: a sale at a gain with a repurchase moves the deferred loss on, and its own gain stays whole", () => {
    const loss = trade("SELL", "X", "10", "700", { ts: "2025-06-01" }); // -300
    const rebuy1 = trade("BUY", "X", "10", "750", { ts: "2025-07-01" });
    const gainSale = trade("SELL", "X", "10", "900", { ts: "2026-06-01" }); // +135: cost 750 × 1.020
    const rebuy2 = trade("BUY", "X", "10", "880", { ts: "2026-06-20" });
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2025-01-01" }),
      loss,
      rebuy1,
      gainSale,
      rebuy2,
    ];

    const y2026 = year(events, 2026);
    const gain = y2026.gains[0]!;
    expect(gain.computablePnL).toBe("135");
    expect(gain.nonComputable).toBe("0");
    expect(gain.carriedOver).toBe("-300");
    expect(gain.washSale?.recipients).toEqual([
      {
        buyEventId: rebuy2.id,
        acquiredAt: rebuy2.ts,
        quantity: "10",
        deferredLoss: "-300",
      },
    ]);
    expect(y2026.integrations).toEqual([]);
    expect(y2026.computableNet).toBe("135");
    expect(y2026.pending).toEqual([
      {
        buyEventId: rebuy2.id,
        acquiredAt: rebuy2.ts,
        instrumentId: "X",
        pieces: [{ originEventId: loss.id, amount: "-300" }],
      },
    ]);
  });

  it("a sale at a gain partly repurchased integrates only the share not repurchased", () => {
    const loss = trade("SELL", "X", "10", "700", { ts: "2025-06-01" }); // -300
    const rebuy1 = trade("BUY", "X", "10", "750", { ts: "2025-07-01" });
    const gainSale = trade("SELL", "X", "10", "900", { ts: "2026-06-01" }); // +135: cost 750 × 1.020
    const rebuy2 = trade("BUY", "X", "4", "352", { ts: "2026-06-20" });
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2025-01-01" }),
      loss,
      rebuy1,
      gainSale,
      rebuy2,
    ];

    const y2026 = year(events, 2026);
    const gain = y2026.gains[0]!;
    expect(gain.computablePnL).toBe("135");
    expect(gain.carriedOver).toBe("-120");
    expect(y2026.integrations.map((i) => [i.originEventId, i.amount])).toEqual([
      [loss.id, "-180"],
    ]);
    expect(y2026.computableNet).toBe("-45");
    expect(y2026.pending[0]?.pieces).toEqual([
      { originEventId: loss.id, amount: "-120" },
    ]);
  });

  it("a sale at a gain carrying nothing claims no units a later loss could use", () => {
    const gainSale = trade("SELL", "X", "5", "700", { ts: "2025-03-01" }); // +191: cost 500 × 1.018
    const buy = trade("BUY", "X", "5", "550", { ts: "2025-03-15" });
    const lossSale = trade("SELL", "X", "5", "400", { ts: "2025-04-01" }); // -109
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2024-01-01" }),
      gainSale,
      buy,
      lossSale,
    ];

    const result = year(events, 2025);
    expect(result.gains[0]!.washSale).toBeNull();
    const loss = result.gains[1]!;
    expect(loss.nonComputable).toBe("-109");
    expect(loss.washSale?.recipients.map((r) => r.buyEventId)).toEqual([
      buy.id,
    ]);
  });

  it("chains the deferral when the sale of the repurchased units trips the rule again", () => {
    const first = trade("SELL", "X", "10", "700", { ts: "2025-06-01" }); // -300
    const rebuy1 = trade("BUY", "X", "10", "750", { ts: "2025-07-01" });
    const second = trade("SELL", "X", "10", "700", { ts: "2026-06-01" }); // -65: cost 750 × 1.020
    const rebuy2 = trade("BUY", "X", "10", "720", { ts: "2026-06-20" });
    const third = trade("SELL", "X", "10", "900", { ts: "2027-06-01" }); // +180: no 2027 table
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2025-01-01" }),
      first,
      rebuy1,
      second,
      rebuy2,
      third,
    ];

    const y2026 = year(events, 2026);
    const gain = y2026.gains[0]!;
    expect(gain.nonComputable).toBe("-65");
    expect(gain.carriedOver).toBe("-300");
    expect(gain.washSale?.recipients[0]?.deferredLoss).toBe("-365");
    expect(y2026.integrations).toEqual([]);
    expect(y2026.computableNet).toBe("0");
    expect(y2026.pending[0]?.pieces).toEqual([
      { originEventId: first.id, amount: "-300" },
      { originEventId: second.id, amount: "-65" },
    ]);

    const y2027 = year(events, 2027);
    expect(y2027.integrations.map((i) => [i.originEventId, i.amount])).toEqual([
      [first.id, "-300"],
      [second.id, "-65"],
    ]);
    expect(y2027.computableNet).toBe("-185");
  });

  it("a partial re-trigger defers again only the share repurchased", () => {
    const first = trade("SELL", "X", "10", "700", { ts: "2025-06-01" }); // -300
    const rebuy1 = trade("BUY", "X", "10", "750", { ts: "2025-07-01" });
    const second = trade("SELL", "X", "10", "700", { ts: "2026-06-01" }); // -65: cost 750 × 1.020
    const rebuy2 = trade("BUY", "X", "4", "280", { ts: "2026-06-20" });
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2025-01-01" }),
      first,
      rebuy1,
      second,
      rebuy2,
    ];

    const y2026 = year(events, 2026);
    const gain = y2026.gains[0]!;
    expect(gain.nonComputable).toBe("-26");
    expect(gain.computablePnL).toBe("-39");
    expect(gain.carriedOver).toBe("-120");
    expect(y2026.integrations.map((i) => i.amount)).toEqual(["-180"]);
    expect(y2026.computableNet).toBe("-219");
  });

  it("spreads a lot's deferral pro rata over the units of that lot", () => {
    const sell = trade("SELL", "X", "10", "700", { ts: "2025-06-01" }); // -300
    const rebuy = trade("BUY", "X", "20", "1500", { ts: "2025-07-01" }); // 10 of 20 repurchase
    const partial = trade("SELL", "X", "5", "400", { ts: "2026-01-15" }); // +25
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2025-01-01" }),
      sell,
      rebuy,
      partial,
    ];

    const y2026 = year(events, 2026);
    expect(y2026.integrations.map((i) => i.amount)).toEqual(["-75"]);
    expect(y2026.pending[0]?.pieces).toEqual([
      { originEventId: sell.id, amount: "-225" },
    ]);
  });

  it("a December loss rebought in January is deferred in the year of the sale", () => {
    const sell = trade("SELL", "X", "10", "700", {
      ts: "2025-12-15T10:00:00Z",
    });
    const rebuy = trade("BUY", "X", "10", "720", {
      ts: "2026-01-20T10:00:00Z",
    });
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2025-03-01" }),
      sell,
      rebuy,
    ];

    const y2025 = year(events, 2025);
    expect(y2025.gains[0]!.nonComputable).toBe("-300");
    expect(y2025.computableNet).toBe("0");
    expect(y2025.pending.map((p) => p.buyEventId)).toEqual([rebuy.id]);
  });

  it("a crypto loss before 2025 computes whole and carries a notice when rebought within a year", () => {
    const sell = trade("SELL", "BTC", "1", "50000", { ts: "2024-05-08" });
    const rebuy = trade("BUY", "BTC", "1", "52000", { ts: "2024-05-20" });
    const events = [
      trade("BUY", "BTC", "1", "60000", { ts: "2024-01-10" }),
      sell,
      rebuy,
    ];

    const result = year(events, 2024, ["BTC"]);
    const gain = result.gains[0]!;
    expect(gain.computablePnL).toBe("-10000");
    expect(gain.washSale).toBeNull();
    expect(gain.unlistedNotice).toEqual({
      buyEventId: rebuy.id,
      buyTs: rebuy.ts,
    });
    expect(result.computableNet).toBe("-10000");
  });

  it("Art. 43.i: a crypto loss rebought whole at another broker is deferred whole", () => {
    const sell = {
      ...trade("SELL", "BTC", "1", "50000", { ts: "2026-05-08T16:39:00Z" }),
      source: "TR_CSV",
    };
    const rebuy = {
      ...trade("BUY", "BTC", "1", "52000", { ts: "2026-07-05T10:00:00Z" }),
      source: "KRAKEN_CSV",
    };
    const events = [
      {
        ...trade("BUY", "BTC", "1", "60000", { ts: "2026-01-10" }),
        source: "TR_CSV",
      },
      sell,
      rebuy,
    ];

    const result = year(events, 2026, ["BTC"]);
    const gain = result.gains[0]!;
    expect(gain.washSale?.assetClass).toBe("fungible-crypto");
    expect(gain.nonComputable).toBe("-10000");
    expect(gain.computablePnL).toBe("0");
    expect(gain.unlistedNotice).toBeNull();
    expect(result.computableNet).toBe("0");
    expect(result.pending).toEqual([
      {
        buyEventId: rebuy.id,
        acquiredAt: rebuy.ts,
        instrumentId: "BTC",
        pieces: [{ originEventId: sell.id, amount: "-10000" }],
      },
    ]);
  });

  it("Art. 43.i: a partial repurchase defers only its share, which computes when those units are sold", () => {
    const sell = trade("SELL", "BTC", "1", "50000", { ts: "2025-06-10" });
    const rebuy = trade("BUY", "BTC", "0.4", "20800", { ts: "2025-06-20" });
    const events = [
      trade("BUY", "BTC", "1", "60000", { ts: "2025-01-10" }),
      sell,
      rebuy,
      trade("SELL", "BTC", "0.4", "22000", { ts: "2026-03-01" }),
    ];

    const sale2025 = year(events, 2025, ["BTC"]);
    expect(sale2025.gains[0]!.nonComputable).toBe("-4000");
    expect(sale2025.gains[0]!.computablePnL).toBe("-6000");
    expect(sale2025.computableNet).toBe("-6000");

    const sale2026 = year(events, 2026, ["BTC"]);
    expect(sale2026.gains[0]!.computablePnL).toBe("784"); // cost 20800 × 1.020
    expect(sale2026.integrations.map((i) => i.amount)).toEqual(["-4000"]);
    expect(sale2026.computableNet).toBe("-3216");
    expect(sale2026.pending).toEqual([]);
  });

  it("nets several sales in a year, mixing gains and deferred losses", () => {
    const events = [
      trade("BUY", "A", "10", "1000", { ts: "2025-01-01" }),
      trade("SELL", "A", "10", "700", { ts: "2025-03-01" }), // -300, deferred
      trade("BUY", "A", "10", "710", { ts: "2025-04-01" }),
      trade("BUY", "B", "10", "1000", { ts: "2025-01-01" }),
      trade("SELL", "B", "10", "1500", { ts: "2025-05-01" }), // +500
    ];

    const result = year(events, 2025);
    expect(result.gains).toHaveLength(2);
    expect(result.computableNet).toBe("500");
  });

  it("taxYearOf over one history agrees with computeTaxLots", () => {
    const events = [
      trade("BUY", "X", "10", "1000", { ts: "2024-01-01" }),
      trade("SELL", "X", "10", "700", { ts: "2025-06-01" }),
      trade("BUY", "X", "10", "750", { ts: "2025-07-01" }),
      trade("SELL", "X", "10", "800", { ts: "2026-06-01" }),
    ];

    const history = computeTaxHistory(events, options(events));
    for (const y of [2024, 2025, 2026, 2027]) {
      expect(taxYearOf(history, y)).toEqual(
        computeTaxLots(events, y, options(events)),
      );
    }
  });
});

describe("an instrument with a trade it cannot convert to euros", () => {
  it("is left out of the FIFO whole, so the other instruments' figures stand", () => {
    const events = [
      trade("BUY", "IE00TEST0001", "10", "1000", { ts: "2025-01-10" }),
      trade("SELL", "IE00TEST0001", "10", "1200", { ts: "2025-06-10" }),
      trade("BUY", "US00TEST0002", "5", "500", { ts: "2025-01-10" }),
      {
        ...trade("SELL", "US00TEST0002", "5", "900", { ts: "2025-06-10" }),
        currency: "USD",
      },
    ];

    const result = taxYearOf(computeTaxHistory(events, options(events)), 2025);
    expect(result.gains.map((g) => g.instrumentId)).toEqual(["IE00TEST0001"]);
  });
});

describe("deferred losses on lots acquired at the same instant", () => {
  it("are listed by buy id, not by the order the ledger settled them in", () => {
    const sameInstant = "2025-02-10T10:00:00Z";
    const events: TradeEvent[] = [
      {
        ...trade("BUY", "TIE", "10", "1000", { ts: "2025-01-10T10:00:00Z" }),
        id: "b-0",
      },
      {
        ...trade("SELL", "TIE", "10", "800", { ts: "2025-02-01T10:00:00Z" }),
        id: "s-0",
      },
      {
        ...trade("BUY", "TIE", "5", "400", { ts: sameInstant }),
        id: "b-2",
        externalId: "x-1",
      },
      {
        ...trade("BUY", "TIE", "5", "400", { ts: sameInstant }),
        id: "b-1",
        externalId: "x-2",
      },
    ];
    const pending =
      computeTaxHistory(events, options(events)).pendingByYear.get(2025) ?? [];
    expect(pending.map((p) => [p.buyEventId, p.pieces[0]?.amount])).toEqual([
      ["b-1", "-100"],
      ["b-2", "-100"],
    ]);
  });
});
