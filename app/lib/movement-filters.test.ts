import { describe, expect, it } from "vitest";

import {
  KRAKEN_SOURCE,
  type Instrument,
  type LedgerEvent,
  TRADE_REPUBLIC_SOURCE,
} from "~/core/domain";

import {
  filterMovements,
  monthNets,
  movementsCsv,
  parseMovementFilters,
  yearsOf,
  yearTotals,
} from "./movement-filters";
import { toMovementRows } from "./movements";

const MADRID = "Europe/Madrid";

const INSTRUMENTS: Instrument[] = [
  { id: "IE00TEST0001", name: "Test World, Acc", type: "ETF", thesis: null },
  { id: "TESTCOIN", name: "Test Coin", type: "CRYPTO", thesis: null },
];

const tr = { currency: "EUR", account: "TR", source: TRADE_REPUBLIC_SOURCE };
const kr = { currency: "EUR", account: "kraken", source: KRAKEN_SOURCE };

const event = (over: Record<string, unknown>): LedgerEvent =>
  ({ ...tr, externalId: String(over.id), ...over }) as LedgerEvent;

const EVENTS: LedgerEvent[] = [
  event({
    id: "b1",
    ts: new Date("2026-03-10T10:00:00Z"),
    type: "BUY",
    instrumentId: "IE00TEST0001",
    quantity: "2",
    price: "50",
    grossAmount: "100.00",
    fees: "1.00",
  }),
  event({
    id: "b2",
    ts: new Date("2026-12-31T23:30:00Z"),
    type: "BUY",
    instrumentId: "IE00TEST0001",
    quantity: "1",
    price: "50",
    grossAmount: "50.00",
    fees: "1.00",
  }),
  event({
    id: "k1",
    ...kr,
    ts: new Date("2026-03-31T22:30:00Z"),
    type: "BUY",
    instrumentId: "TESTCOIN",
    quantity: "1",
    price: "20",
    grossAmount: "20.00",
    fees: "0.50",
  }),
  event({
    id: "sb",
    ts: new Date("2026-03-11T10:00:00Z"),
    type: "BUY",
    instrumentId: "IE00TEST0001",
    quantity: "0.1",
    price: "50",
    grossAmount: "5.00",
    fees: "0",
    funding: "IN_KIND",
  }),
  event({
    id: "d1",
    ts: new Date("2026-03-12T10:00:00Z"),
    type: "DIVIDEND",
    instrumentId: "IE00TEST0001",
    grossAmount: "3.00",
    taxWithheld: "0.57",
  }),
  event({
    id: "i1",
    ts: new Date("2026-04-01T08:00:00Z"),
    type: "INTEREST",
    grossAmount: "2.00",
    taxWithheld: "0.38",
  }),
  event({
    id: "w1",
    ts: new Date("2026-05-01T08:00:00Z"),
    type: "WITHDRAWAL",
    grossAmount: "30.00",
  }),
  event({
    id: "dep",
    ts: new Date("2025-06-01T08:00:00Z"),
    type: "DEPOSIT",
    grossAmount: "500.00",
  }),
];

const rows = toMovementRows(EVENTS, INSTRUMENTS);
const ids = (list: { id: string }[]) => list.map((r) => r.id).sort();
const filters = (query: string) =>
  parseMovementFilters(new URLSearchParams(query));

describe("parseMovementFilters", () => {
  it("reads what it knows and drops anything else", () => {
    expect(filters("type=sells&broker=kraken&year=2026&instrument=X")).toEqual({
      type: "sells",
      broker: "kraken",
      year: 2026,
      instrument: "X",
    });
    expect(filters("type=FEE&broker=degiro&year=26")).toEqual({
      type: "all",
      broker: null,
      year: null,
      instrument: null,
    });
  });
});

describe("filterMovements", () => {
  it("filters by type, broker, instrument and the year of the residence's zone", () => {
    expect(ids(filterMovements(rows, filters("type=cash"), MADRID))).toEqual([
      "dep",
      "w1",
    ]);
    expect(
      ids(filterMovements(rows, filters("broker=kraken"), MADRID)),
    ).toEqual(["k1"]);
    expect(
      ids(filterMovements(rows, filters("instrument=TESTCOIN"), MADRID)),
    ).toEqual(["k1"]);
    expect(ids(filterMovements(rows, filters("year=2027"), MADRID))).toEqual([
      "b2",
    ]);
  });

  it("lists the years present, newest first", () => {
    expect(yearsOf(rows, MADRID)).toEqual([2027, 2026, 2025]);
  });
});

describe("yearTotals", () => {
  it("contributes what left the bank for purchases, fees in, in kind out", () => {
    expect(yearTotals(EVENTS, 2026, MADRID, null)).toEqual({
      contributed: "121.50",
      withdrawn: "30.00",
      income: "5.00",
      fees: "1.50",
    });
  });

  it("puts 31 December late evening UTC in the next Madrid year", () => {
    expect(yearTotals(EVENTS, 2027, MADRID, null).contributed).toBe("51.00");
  });

  it("narrows to one broker", () => {
    expect(yearTotals(EVENTS, 2026, MADRID, "kraken")).toEqual({
      contributed: "20.50",
      withdrawn: "0.00",
      income: "0.00",
      fees: "0.50",
    });
  });
});

describe("monthNets", () => {
  it("adds the cash of each Madrid month, a purchase on 31 March at night in April", () => {
    const nets = monthNets(rows, MADRID);
    expect(nets.get("2026-03")).toBe("-103.57");
    expect(nets.get("2026-04")).toBe("-18.88");
    expect(nets.get("2026-05")).toBe("-30.00");
  });
});

describe("movementsCsv", () => {
  it("writes one line per row, quoting a name with a comma", () => {
    const csv = movementsCsv(
      filterMovements(
        rows,
        filters("type=buys&broker=trade-republic&year=2027"),
        MADRID,
      ),
    );
    expect(csv).toBe(
      "date,type,in_kind,swap,broker,instrument_id,instrument,quantity,price_eur,costs_eur,amount_eur,currency\r\n" +
        '2026-12-31T23:30:00.000Z,BUY,0,0,trade-republic,IE00TEST0001,"Test World, Acc",1,50,1.00,-51.00,EUR\r\n',
    );
  });
});
