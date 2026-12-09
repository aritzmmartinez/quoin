import Decimal from "decimal.js";

import { fiscalYearOf, periodOf } from "~/core/calendar";
import {
  isInKind,
  KRAKEN_SOURCE,
  type LedgerEvent,
  type LedgerEventType,
  TRADE_REPUBLIC_SOURCE,
} from "~/core/domain";
import { baseOf, bookable } from "~/core/fx";
import { computeTotalContributed } from "~/core/projections";

import type { MovementRow } from "./movements";

export const MOVEMENT_TYPES = [
  "all",
  "buys",
  "sells",
  "dividends",
  "interest",
  "cash",
] as const;
export type MovementTypeFilter = (typeof MOVEMENT_TYPES)[number];

export const BROKERS = ["trade-republic", "kraken"] as const;
export type Broker = (typeof BROKERS)[number];

export const TYPE_PARAM = "type";
export const BROKER_PARAM = "broker";
export const YEAR_PARAM = "year";
export const INSTRUMENT_PARAM = "instrument";

const TYPES_OF: Record<
  Exclude<MovementTypeFilter, "all">,
  readonly LedgerEventType[]
> = {
  buys: ["BUY"],
  sells: ["SELL"],
  dividends: ["DIVIDEND"],
  interest: ["INTEREST"],
  cash: ["DEPOSIT", "WITHDRAWAL"],
};

export function brokerOf(source: string): Broker | null {
  if (source === TRADE_REPUBLIC_SOURCE) return "trade-republic";
  if (source === KRAKEN_SOURCE) return "kraken";
  return null;
}

export interface MovementFilters {
  type: MovementTypeFilter;
  broker: Broker | null;
  year: number | null;
  instrument: string | null;
}

export function parseMovementFilters(params: URLSearchParams): MovementFilters {
  const type = params.get(TYPE_PARAM);
  const broker = params.get(BROKER_PARAM);
  const year = params.get(YEAR_PARAM);
  return {
    type: (MOVEMENT_TYPES as readonly (string | null)[]).includes(type)
      ? (type as MovementTypeFilter)
      : "all",
    broker: (BROKERS as readonly (string | null)[]).includes(broker)
      ? (broker as Broker)
      : null,
    year: year !== null && /^\d{4}$/.test(year) ? Number(year) : null,
    instrument: params.get(INSTRUMENT_PARAM) || null,
  };
}

export function filterMovements(
  rows: readonly MovementRow[],
  filters: MovementFilters,
  zone: string,
): MovementRow[] {
  return rows.filter(
    (row) =>
      (filters.type === "all" || TYPES_OF[filters.type].includes(row.type)) &&
      (filters.broker === null || brokerOf(row.source) === filters.broker) &&
      (filters.year === null ||
        fiscalYearOf(new Date(row.t), zone) === filters.year) &&
      (filters.instrument === null || row.instrumentId === filters.instrument),
  );
}

export function yearsOf(rows: readonly MovementRow[], zone: string): number[] {
  return [
    ...new Set(rows.map((row) => fiscalYearOf(new Date(row.t), zone))),
  ].sort((a, b) => b - a);
}

export function monthNets(
  rows: readonly MovementRow[],
  zone: string,
): Map<string, string> {
  const nets = new Map<string, Decimal>();
  for (const row of rows) {
    const period = periodOf(new Date(row.t), zone);
    const net = nets.get(period) ?? new Decimal(0);
    nets.set(
      period,
      row.amount === null || row.swap ? net : net.plus(row.amount),
    );
  }
  return new Map([...nets].map(([period, net]) => [period, net.toFixed(2)]));
}

export interface YearTotals {
  contributed: string;
  withdrawn: string;
  income: string;
  fees: string;
}

export function yearTotals(
  events: readonly LedgerEvent[],
  year: number,
  zone: string,
  broker: Broker | null,
): YearTotals {
  const inYear = bookable(events).filter(
    (e) =>
      fiscalYearOf(e.ts, zone) === year &&
      (broker === null || brokerOf(e.source) === broker),
  );
  let withdrawn = new Decimal(0);
  let income = new Decimal(0);
  let fees = new Decimal(0);
  for (const e of inYear) {
    if (e.type === "WITHDRAWAL")
      withdrawn = withdrawn.plus(baseOf(e, "grossAmount").toString());
    else if ((e.type === "DIVIDEND" || e.type === "INTEREST") && !isInKind(e))
      income = income.plus(baseOf(e, "grossAmount").toString());
    else if (e.type === "BUY" || e.type === "SELL")
      fees = fees.plus(baseOf(e, "fees").toString());
  }
  return {
    contributed: new Decimal(computeTotalContributed(inYear)).toFixed(2),
    withdrawn: withdrawn.toFixed(2),
    income: income.toFixed(2),
    fees: fees.toFixed(2),
  };
}

const CSV_COLUMNS = [
  "date",
  "type",
  "in_kind",
  "swap",
  "broker",
  "instrument_id",
  "instrument",
  "quantity",
  "price_eur",
  "costs_eur",
  "amount_eur",
  "currency",
] as const;

function csvField(value: string | null): string {
  if (value === null) return "";
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function movementsCsv(rows: readonly MovementRow[]): string {
  const lines = rows.map((row) =>
    [
      row.t,
      row.type,
      row.inKind ? "1" : "0",
      row.swap ? "1" : "0",
      brokerOf(row.source) ?? row.source,
      row.instrumentId,
      row.instrumentName,
      row.quantity,
      row.price,
      row.costs,
      row.amount,
      row.currency,
    ]
      .map(csvField)
      .join(","),
  );
  return [CSV_COLUMNS.join(","), ...lines].join("\r\n") + "\r\n";
}
