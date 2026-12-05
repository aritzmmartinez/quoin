import Decimal from "decimal.js";

import {
  effectiveExposure,
  type ExposureKind,
  type Instrument,
  type InstrumentType,
  type Thesis,
} from "~/core/domain";
import type { MarketValue, Position, TradeMeta } from "~/core/projections";

import type { Copy } from "./i18n";
import { intlTag, type Locale } from "./locale";
import { filterBySearch } from "./search";

export const ASSET_GROUPS = [
  "equity",
  "bonds",
  "crypto",
  "commodities",
  "unclassified",
] as const;
export type AssetGroup = (typeof ASSET_GROUPS)[number];

const GROUP_OF_KIND: Record<ExposureKind, AssetGroup> = {
  COMPANY: "equity",
  EQUITY_FUND: "equity",
  BOND_FUND: "bonds",
  CRYPTO: "crypto",
  COMMODITY: "commodities",
};

export function assetGroupOf(
  instrument: Pick<Instrument, "type" | "exposureKind"> | undefined,
): AssetGroup {
  const kind = instrument ? effectiveExposure(instrument).kind : null;
  return kind === null ? "unclassified" : GROUP_OF_KIND[kind];
}

export interface PortfolioRow {
  instrumentId: string;
  group: AssetGroup;
  name: string;
  type: InstrumentType | null;
  exposureKind: ExposureKind | null;
  thesis: Thesis | null;
  assetClass: string | null;
  quantity: string;
  averageCost: string;
  costBasis: string;
  realizedPnL: string;
  price: string | null;
  marketValue: string | null;
  unrealizedPnL: string | null;
  returnPct: string | null;
  weight: string | null;
  firstTradeAt: string | null;
  lastTradeAt: string | null;
  tradeCount: number;
}

export const SORT_KEYS = [
  "name",
  "type",
  "quantity",
  "price",
  "averageCost",
  "costBasis",
  "marketValue",
  "unrealizedPnL",
  "returnPct",
  "weight",
] as const;

export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = "asc" | "desc";

export interface Sort {
  key: SortKey;
  dir: SortDir;
}

const DEFAULT_DIR: Record<SortKey, SortDir> = {
  name: "asc",
  type: "asc",
  quantity: "desc",
  price: "desc",
  averageCost: "desc",
  costBasis: "desc",
  marketValue: "desc",
  unrealizedPnL: "desc",
  returnPct: "desc",
  weight: "desc",
};

export const DEFAULT_SORT: Sort = { key: "weight", dir: DEFAULT_DIR.weight };

function isSortKey(value: string | null): value is SortKey {
  return value !== null && (SORT_KEYS as readonly string[]).includes(value);
}

export function parseSort(params: URLSearchParams): Sort {
  const rawKey = params.get("sort");
  const rawDir = params.get("dir");
  const key = isSortKey(rawKey) ? rawKey : DEFAULT_SORT.key;
  const dir: SortDir =
    rawDir === "asc" || rawDir === "desc" ? rawDir : DEFAULT_DIR[key];
  return { key, dir };
}

export function nextSort(key: SortKey, current: Sort): Sort {
  if (key === current.key) {
    return { key, dir: current.dir === "asc" ? "desc" : "asc" };
  }
  return { key, dir: DEFAULT_DIR[key] };
}

export function toPortfolioRows(
  positions: readonly Position[],
  instruments: readonly Instrument[],
  tradeMeta: ReadonlyMap<string, TradeMeta>,
  marketValues: ReadonlyMap<string, MarketValue>,
  prices: ReadonlyMap<string, { price: string }> = new Map(),
): PortfolioRow[] {
  const byId = new Map(instruments.map((i) => [i.id, i]));

  return positions
    .filter((p) => new Decimal(p.quantity).gt(0))
    .map((p) => {
      const instrument = byId.get(p.instrumentId);
      const meta = tradeMeta.get(p.instrumentId);
      const market = marketValues.get(p.instrumentId);
      const unrealized = market?.unrealizedPnL ?? null;
      const cost = new Decimal(p.costBasis);
      return {
        instrumentId: p.instrumentId,
        group: assetGroupOf(instrument),
        name: instrument?.name ?? p.instrumentId,
        type: instrument?.type ?? null,
        exposureKind: instrument?.exposureKind ?? null,
        thesis: instrument?.thesis ?? null,
        assetClass: instrument?.assetClass ?? null,
        quantity: p.quantity,
        averageCost: p.averageCost,
        costBasis: p.costBasis,
        realizedPnL: p.realizedPnL,
        price:
          market?.marketValue == null
            ? null
            : (prices.get(p.instrumentId)?.price ?? null),
        marketValue: market?.marketValue ?? null,
        unrealizedPnL: unrealized,
        returnPct:
          unrealized === null || cost.isZero()
            ? null
            : new Decimal(unrealized).div(cost).toFixed(6),
        weight: market?.weight ?? null,
        firstTradeAt: meta?.firstTradeAt.toISOString() ?? null,
        lastTradeAt: meta?.lastTradeAt.toISOString() ?? null,
        tradeCount: meta?.tradeCount ?? 0,
      };
    });
}

const NUMERIC_KEYS = new Set<SortKey>([
  "quantity",
  "price",
  "returnPct",
  "averageCost",
  "costBasis",
  "marketValue",
  "unrealizedPnL",
  "weight",
]);

function compareValues(
  a: PortfolioRow,
  b: PortfolioRow,
  key: SortKey,
  labels: Copy["labels"],
  tag: string,
): number {
  if (NUMERIC_KEYS.has(key)) {
    return new Decimal(a[key] as string).comparedTo(
      new Decimal(b[key] as string),
    );
  }
  if (key === "type") {
    return labels.instrumentType[a.type as InstrumentType].localeCompare(
      labels.instrumentType[b.type as InstrumentType],
      tag,
      { sensitivity: "base" },
    );
  }
  return a.name.localeCompare(b.name, tag, { sensitivity: "base" });
}

export function sortPortfolioRows(
  rows: readonly PortfolioRow[],
  sort: Sort,
  labels: Copy["labels"],
  locale: Locale,
): PortfolioRow[] {
  const tag = intlTag(locale);
  const factor = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const av = a[sort.key];
    const bv = b[sort.key];
    const aNull = av === null || av === undefined;
    const bNull = bv === null || bv === undefined;
    if (aNull && bNull) return 0;
    if (aNull) return 1;
    if (bNull) return -1;
    return factor * compareValues(a, b, sort.key, labels, tag);
  });
}

function sumOrNull(
  rows: readonly PortfolioRow[],
  field: "marketValue" | "unrealizedPnL",
): string | null {
  const priced = rows.filter((r) => r[field] !== null);
  if (priced.length === 0) return null;
  return priced
    .reduce(
      (sum, r) => sum.plus(new Decimal(r[field] as string)),
      new Decimal(0),
    )
    .toFixed(2);
}

export function totalInvested(rows: readonly PortfolioRow[]): string {
  return rows
    .reduce((sum, r) => sum.plus(new Decimal(r.costBasis)), new Decimal(0))
    .toFixed(2);
}

export function totalMarketValue(rows: readonly PortfolioRow[]): string | null {
  return sumOrNull(rows, "marketValue");
}
export function totalUnrealizedPnL(
  rows: readonly PortfolioRow[],
): string | null {
  return sumOrNull(rows, "unrealizedPnL");
}

export interface HeldValue {
  value: Decimal;
  unpriced: boolean;
}

export function heldValuesByInstrument(
  positions: readonly Position[],
  marketValues: ReadonlyMap<string, MarketValue>,
): Map<string, HeldValue> {
  const held = new Map<string, HeldValue>();

  for (const position of positions) {
    if (!new Decimal(position.quantity).gt(0)) continue;
    const market = marketValues.get(position.instrumentId);
    held.set(position.instrumentId, {
      value: new Decimal(market?.marketValue ?? 0),
      unpriced: market?.marketValue == null,
    });
  }

  return held;
}

export const GROUP_PARAM = "group";
export const CATEGORY_PARAM = "category";
export const PORTFOLIO_QUERY_PARAM = "q";

export type PortfolioGrouping = "category" | "none";

export interface PortfolioView {
  grouping: PortfolioGrouping;
  category: AssetGroup | null;
  query: string;
}

export function parsePortfolioView(params: URLSearchParams): PortfolioView {
  const category = params.get(CATEGORY_PARAM);
  return {
    grouping: params.get(GROUP_PARAM) === "none" ? "none" : "category",
    category: (ASSET_GROUPS as readonly (string | null)[]).includes(category)
      ? (category as AssetGroup)
      : null,
    query: params.get(PORTFOLIO_QUERY_PARAM) ?? "",
  };
}

export function filterPortfolioRows(
  rows: readonly PortfolioRow[],
  view: Pick<PortfolioView, "category" | "query">,
): PortfolioRow[] {
  const kept = rows.filter(
    (row) => view.category === null || row.group === view.category,
  );
  return filterBySearch(kept, view.query, (row) => [
    row.name,
    row.instrumentId,
  ]);
}

export interface PortfolioGroup {
  group: AssetGroup;
  rows: PortfolioRow[];
  marketValue: string | null;
  unrealizedPnL: string | null;
  weight: string | null;
}

export function groupPortfolioRows(
  rows: readonly PortfolioRow[],
): PortfolioGroup[] {
  return ASSET_GROUPS.flatMap((group) => {
    const members = rows.filter((row) => row.group === group);
    if (members.length === 0) return [];
    const weighed = members.filter((row) => row.weight !== null);
    return [
      {
        group,
        rows: members,
        marketValue: totalMarketValue(members),
        unrealizedPnL: totalUnrealizedPnL(members),
        weight:
          weighed.length === 0
            ? null
            : weighed
                .reduce(
                  (sum, row) => sum.plus(new Decimal(row.weight as string)),
                  new Decimal(0),
                )
                .toFixed(6),
      },
    ];
  });
}
