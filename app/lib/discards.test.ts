import { describe, expect, it } from "vitest";

import {
  describeRow,
  discardGroups,
  fileErrorMessage,
  nestedRowLabel,
  rowTypeLabel,
} from "./discards";
import { createFormat } from "./format";
import { en } from "./i18n/en";
import { es } from "./i18n/es";

const enFormat = createFormat("en", "Europe/Madrid");
const esFormat = createFormat("es", "Europe/Madrid");

const at = (instrument: string | null) => ({
  date: "2026-02-01T09:00:00.000Z",
  type: "reward",
  subtype: null,
  instrument,
});

describe("discardGroups", () => {
  it("orders reasons with the ones that leave a position wrong first", () => {
    const groups = discardGroups({
      discarded: {
        unsupported: 1,
        "internal-move": 3,
        "crypto-transfer": 1,
        "card-spending": 4,
      },
      discardedDetails: {
        unsupported: [at("Test ETF")],
        "internal-move": [at("SOL"), at("ETH"), at("SOL")],
        "crypto-transfer": [at("BTC")],
      },
    });

    expect(groups.map((g) => [g.reason, g.count, g.affectsPosition])).toEqual([
      ["crypto-transfer", 1, true],
      ["internal-move", 3, false],
      ["card-spending", 4, false],
      ["unsupported", 1, false],
    ]);
  });

  it("counts each reason's groups by asset, most frequent first", () => {
    const [group] = discardGroups({
      discarded: { "internal-move": 4 },
      discardedDetails: {
        "internal-move": [at("SOL"), at("ETH"), at("SOL"), at(null)],
      },
    });

    expect(group?.byInstrument).toEqual([
      { instrument: "SOL", count: 2 },
      { instrument: null, count: 1 },
      { instrument: "ETH", count: 1 },
    ]);
  });

  it("keeps a reason that carries only a count, with no breakdown", () => {
    const [group] = discardGroups({
      discarded: { "card-spending": 7 },
      discardedDetails: {},
    });

    expect(group).toMatchObject({
      reason: "card-spending",
      count: 7,
      details: [],
      byInstrument: [],
    });
  });

  it("is empty when nothing was set aside", () => {
    expect(discardGroups({ discarded: {}, discardedDetails: {} })).toEqual([]);
  });
});

describe("rowTypeLabel", () => {
  it.each([
    [es, "BUY", "Compra"],
    [es, "DEPOSIT", "Ingreso"],
    [en, "BUY", "Buy"],
    [en, "DIVIDEND", "Dividend"],
  ])("labels a ledger type as Movements does", (copy, type, label) => {
    expect(rowTypeLabel(copy, null, type)).toBe(label);
    expect(rowTypeLabel(copy, "trade-republic", type)).toBe(label);
  });

  it.each([
    [es, "trade-republic", "BENEFITS_SAVEBACK", "Saveback"],
    [en, "trade-republic", "CARD_TRANSACTION", "Card payment"],
    [es, "kraken", "receive", "Recepción"],
    [en, "kraken", "hybridearnwithdrawal", "Earn withdrawal"],
  ] as const)(
    "labels a broker's own type through that broker's map",
    (copy, broker, type, label) => {
      expect(rowTypeLabel(copy, broker, type)).toBe(label);
    },
  );

  it("never reads one broker's code through another broker's map", () => {
    expect(rowTypeLabel(es, "kraken", "BENEFITS_SAVEBACK")).toBe(
      "BENEFITS_SAVEBACK",
    );
    expect(rowTypeLabel(es, "trade-republic", "deposit")).toBe("deposit");
    expect(rowTypeLabel(es, null, "receive")).toBe("receive");
  });

  it.each(["staking", "SOMETHING_NEW", "toString", "hasOwnProperty"])(
    "keeps a type it does not know, %s, as it came",
    (type) => {
      expect(rowTypeLabel(es, "kraken", type)).toBe(type);
      expect(rowTypeLabel(es, "trade-republic", type)).toBe(type);
    },
  );

  it("names a row with an error by the same label", () => {
    expect(
      describeRow(es, esFormat, "trade-republic", {
        externalId: "s1",
        position: null,
        at: "2025-12-01T08:00:00.000Z",
        date: null,
        type: "BENEFITS_SAVEBACK",
      }),
    ).toBe("Saveback · 1 dic 2025 · s1");
  });
});

describe("a row-level warning", () => {
  it("warns for a group when any of its rows changes a position", () => {
    const dividend = { ...at("Test Bond"), affectsPosition: false };
    const trade = { ...at("Test Bond"), affectsPosition: true };
    const flag = (details: (typeof dividend)[]) =>
      discardGroups({
        discarded: { "unsupported-asset-class": details.length },
        discardedDetails: { "unsupported-asset-class": details },
      })[0]?.affectsPosition;

    expect(flag([dividend])).toBe(false);
    expect(flag([dividend, trade])).toBe(true);
  });
});

describe("describeRow", () => {
  it("names a row by its type, date and id, or by its position when it has no id", () => {
    const row = { at: "2025-01-04T10:00:00.000Z", date: null, type: "BUY" };
    expect(
      describeRow(en, enFormat, "trade-republic", {
        ...row,
        externalId: "t1",
        position: null,
      }),
    ).toBe("Buy · 4 Jan 2025 · t1");
    expect(
      describeRow(es, esFormat, "trade-republic", {
        ...row,
        externalId: null,
        position: 4,
      }),
    ).toBe("Compra · 4 ene 2025 · fila 4");
  });

  it("shows the day of the instant read in the display zone, not the clock it was written in", () => {
    expect(
      describeRow(es, createFormat("es", "Europe/Madrid"), "kraken", {
        externalId: "D1",
        position: null,
        at: "2025-12-31T23:30:00.000Z",
        date: null,
        type: "deposit",
      }),
    ).toBe("Ingreso · 1 ene 2026 · D1");
  });

  it("keeps the date as written when it could not be read", () => {
    expect(
      describeRow(en, enFormat, "trade-republic", {
        externalId: "t9",
        position: null,
        at: null,
        date: "yesterday",
        type: "BUY",
      }),
    ).toBe("Buy · yesterday · t9");
  });
});

describe("fileErrorMessage", () => {
  it("names the column, or the row and why it cannot be read", () => {
    expect(
      fileErrorMessage(en, enFormat, null, {
        reason: "missing-column",
        column: "asset_class",
        row: null,
      }),
    ).toContain("asset_class");
    expect(
      fileErrorMessage(en, enFormat, "kraken", {
        reason: "invalid-number",
        column: null,
        row: {
          externalId: "D1",
          position: null,
          at: "2026-01-05T10:00:00.000Z",
          date: null,
          type: "deposit",
        },
      }),
    ).toContain("(Deposit · 5 Jan 2026 · D1: Invalid number)");
  });
});

describe("nestedRowLabel", () => {
  it("calls a row under a repeated id another row with that id, and any other the same operation", () => {
    expect(nestedRowLabel(es, { reason: "duplicate-id" })).toBe(
      "otra fila con el mismo identificador",
    );
    expect(nestedRowLabel(en, { reason: "duplicate-id" })).toBe(
      "another row with the same id",
    );
    expect(nestedRowLabel(es, { reason: "missing-instrument" })).toBe(
      "misma operación",
    );
  });
});
