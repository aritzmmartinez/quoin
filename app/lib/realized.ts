import Decimal from "decimal.js";

import type { Instrument, Thesis } from "~/core/domain";
import type { RealizedSale } from "~/core/projections";
import { fiscalYearOf } from "~/core/calendar";

import { PAGE_PARAM, type PageInfo, paginate } from "./pagination";

export interface RealizedRow {
  id: string;
  t: string;
  year: number;
  instrumentId: string;
  name: string;
  thesis: Thesis | null;
  quantity: string;
  price: string | null;
  grossAmount: string;
  fees: string;
  costBasis: string;
  realizedPnL: string;
  returnPct: string | null;
  holdingDays: number | null;
}

export const REALIZED_SORT_KEYS = [
  "date",
  "name",
  "quantity",
  "price",
  "grossAmount",
  "fees",
  "costBasis",
  "realizedPnL",
  "returnPct",
  "holdingDays",
] as const;

export type RealizedSortKey = (typeof REALIZED_SORT_KEYS)[number];
export type RealizedSortDir = "asc" | "desc";

export interface RealizedSort {
  key: RealizedSortKey;
  dir: RealizedSortDir;
}

const DEFAULT_DIR: Record<RealizedSortKey, RealizedSortDir> = {
  date: "desc",
  name: "asc",
  quantity: "desc",
  price: "desc",
  grossAmount: "desc",
  fees: "desc",
  costBasis: "desc",
  realizedPnL: "desc",
  returnPct: "desc",
  holdingDays: "desc",
};

export const DEFAULT_REALIZED_SORT: RealizedSort = {
  key: "date",
  dir: DEFAULT_DIR.date,
};

function isSortKey(value: string | null): value is RealizedSortKey {
  return (
    value !== null && (REALIZED_SORT_KEYS as readonly string[]).includes(value)
  );
}

export function parseRealizedSort(params: URLSearchParams): RealizedSort {
  const rawKey = params.get("sort");
  const rawDir = params.get("dir");
  const key = isSortKey(rawKey) ? rawKey : DEFAULT_REALIZED_SORT.key;
  const dir: RealizedSortDir =
    rawDir === "asc" || rawDir === "desc" ? rawDir : DEFAULT_DIR[key];
  return { key, dir };
}

export function nextRealizedSort(
  key: RealizedSortKey,
  current: RealizedSort,
): RealizedSort {
  if (key === current.key) {
    return { key, dir: current.dir === "asc" ? "desc" : "asc" };
  }
  return { key, dir: DEFAULT_DIR[key] };
}

export function toRealizedRows(
  sales: readonly RealizedSale[],
  instruments: readonly Instrument[],
  zone: string,
): RealizedRow[] {
  const byId = new Map(instruments.map((i) => [i.id, i]));

  return sales.map((sale) => ({
    id: sale.eventId,
    t: sale.ts.toISOString(),
    year: fiscalYearOf(sale.ts, zone),
    instrumentId: sale.instrumentId,
    name: byId.get(sale.instrumentId)?.name ?? sale.instrumentId,
    thesis: byId.get(sale.instrumentId)?.thesis ?? null,
    quantity: sale.quantity,
    price: sale.price,
    grossAmount: sale.grossAmount,
    fees: sale.fees,
    costBasis: sale.costBasis,
    realizedPnL: sale.realizedPnL,
    returnPct: sale.returnPct,
    holdingDays: sale.holdingDays,
  }));
}

const NUMERIC_KEYS = new Set<RealizedSortKey>([
  "quantity",
  "price",
  "grossAmount",
  "fees",
  "costBasis",
  "realizedPnL",
  "returnPct",
]);

function compareValues(
  a: RealizedRow,
  b: RealizedRow,
  key: RealizedSortKey,
  tag: string,
): number {
  if (key === "date") return a.t.localeCompare(b.t);
  if (key === "name")
    return a.name.localeCompare(b.name, tag, {
      sensitivity: "base",
    });
  if (key === "holdingDays") return (a.holdingDays ?? 0) - (b.holdingDays ?? 0);
  if (NUMERIC_KEYS.has(key)) {
    return new Decimal(a[key] as string).comparedTo(
      new Decimal(b[key] as string),
    );
  }
  return 0;
}

export function sortRealizedRows(
  rows: readonly RealizedRow[],
  sort: RealizedSort,
  tag = "es-ES",
): RealizedRow[] {
  const factor = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const av = a[sort.key === "date" ? "t" : sort.key];
    const bv = b[sort.key === "date" ? "t" : sort.key];
    const aNull = av === null || av === undefined;
    const bNull = bv === null || bv === undefined;
    if (aNull && bNull) return 0;
    if (aNull) return 1;
    if (bNull) return -1;
    return factor * compareValues(a, b, sort.key, tag);
  });
}

export interface RealizedTotals {
  count: number;
  grossAmount: string;
  fees: string;
  costBasis: string;
  realizedPnL: string;
  returnPct: string | null;
  gains: string;
  losses: string;
  winners: number;
}

export interface GainsAndLosses {
  gains: string;
  losses: string;
  winners: number;
}

export function gainsAndLosses(results: readonly string[]): GainsAndLosses {
  let gains = new Decimal(0);
  let losses = new Decimal(0);
  let winners = 0;
  for (const result of results) {
    const value = new Decimal(result);
    if (value.gt(0)) {
      gains = gains.plus(value);
      winners += 1;
    } else losses = losses.plus(value);
  }
  return { gains: gains.toFixed(2), losses: losses.toFixed(2), winners };
}

function sum(rows: readonly RealizedRow[], field: keyof RealizedRow): Decimal {
  return rows.reduce(
    (total, row) => total.plus(new Decimal(row[field] as string)),
    new Decimal(0),
  );
}

export function realizedTotals(rows: readonly RealizedRow[]): RealizedTotals {
  const costBasis = sum(rows, "costBasis");
  const realizedPnL = sum(rows, "realizedPnL");

  return {
    count: rows.length,
    grossAmount: sum(rows, "grossAmount").toFixed(2),
    fees: sum(rows, "fees").toFixed(2),
    costBasis: costBasis.toFixed(2),
    realizedPnL: realizedPnL.toFixed(2),
    returnPct: costBasis.isZero()
      ? null
      : realizedPnL.div(costBasis).toFixed(6),
    ...gainsAndLosses(rows.map((row) => row.realizedPnL)),
  };
}

export const REALIZED_VIEWS = ["sales", "tax"] as const;
export type RealizedView = (typeof REALIZED_VIEWS)[number];
export const DEFAULT_REALIZED_VIEW: RealizedView = "sales";
export const REALIZED_VIEW_PARAM = "view";

export function parseRealizedView(params: URLSearchParams): RealizedView {
  const raw = params.get(REALIZED_VIEW_PARAM);
  return raw !== null && (REALIZED_VIEWS as readonly string[]).includes(raw)
    ? (raw as RealizedView)
    : DEFAULT_REALIZED_VIEW;
}

export function realizedViewHref(
  params: URLSearchParams,
  view: RealizedView,
): string {
  const next = new URLSearchParams(params);
  next.delete(PAGE_PARAM);
  if (view === DEFAULT_REALIZED_VIEW) {
    next.delete(REALIZED_VIEW_PARAM);
    next.delete("year");
  } else {
    next.set(REALIZED_VIEW_PARAM, view);
  }
  return `?${next.toString()}`;
}

export interface RealizedYear {
  year: number;
  rows: RealizedRow[];
  totals: RealizedTotals;
}

export function groupRealizedByYear(
  rows: readonly RealizedRow[],
  sort: RealizedSort,
  tag = "es-ES",
): RealizedYear[] {
  const byYear = new Map<number, RealizedRow[]>();
  for (const row of rows) {
    const bucket = byYear.get(row.year);
    if (bucket) bucket.push(row);
    else byYear.set(row.year, [row]);
  }

  const ascending = sort.key === "date" && sort.dir === "asc";

  return [...byYear.entries()]
    .sort(([a], [b]) => (ascending ? a - b : b - a))
    .map(([year, yearRows]) => ({
      year,
      rows: sortRealizedRows(yearRows, sort, tag),
      totals: realizedTotals(yearRows),
    }));
}

export interface RealizedYearPage extends RealizedYear {
  continued: boolean;
}

export function pageRealizedYears(
  years: readonly RealizedYear[],
  page: number,
  size: number,
): { years: RealizedYearPage[]; info: PageInfo } {
  const flat = years.flatMap((group) =>
    group.rows.map((row, index) => ({ group, row, index })),
  );
  const { items, info } = paginate(flat, page, size);
  const out: RealizedYearPage[] = [];
  for (const { group, row, index } of items) {
    const last = out.at(-1);
    if (last?.year === group.year) last.rows.push(row);
    else
      out.push({
        year: group.year,
        totals: group.totals,
        rows: [row],
        continued: index > 0,
      });
  }
  return { years: out, info };
}
