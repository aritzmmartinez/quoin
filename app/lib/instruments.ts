import Decimal from "decimal.js";

import {
  effectiveExposure,
  resolveIntrinsic,
  type EffectiveExposure,
  type ExposureKind,
  type Instrument,
  type InstrumentType,
  type LeafId,
  type Thesis,
} from "~/core/domain";
import type { EtfHolding, HoldingsBlock } from "~/core/ports";
import type { MarketValue, Position } from "~/core/projections";

import { isCoarseSeries } from "./coarse-candles";
import { holdingsSignature } from "./holdings-import";
import { hasObsoleteVenue } from "./obsolete-venues";

export interface InstrumentListItem {
  id: string;
  name: string;
  type: InstrumentType;
  quoteSymbol: string | null;
  exposureKind: ExposureKind | null;
  exposure: EffectiveExposure;
  exposureLeafId: string | null;
  ter: string | null;
  hedgedToBase: boolean;
  thesis: Thesis | null;
  resolvesTo: LeafId | null;
  isExplicit: boolean;
  quantity: string;
  isClosed: boolean;
  value: string | null;
  holdingsCount: number;
  holdingsCovered: string | null;
  holdingsAsOf: string | null;
  holdingsAsOfInferred: boolean;
  holdingsSignature: string | null;
  obsoleteVenues: boolean;
  historyStart: string | null;
  historyCount: number;
  coarseHistory: boolean;
  noDailyHistory: boolean;
}

export function toInstrumentListItems(
  instruments: readonly Instrument[],
  positions: readonly Position[],
  marketValues: ReadonlyMap<string, MarketValue>,
  holdings: ReadonlyMap<string, EtfHolding[]> = new Map(),
  tag = "es-ES",
  candleTimes: ReadonlyMap<string, readonly Date[]> = new Map(),
  dailyHistoryIds: ReadonlySet<string> = new Set(),
  blocks: ReadonlyMap<string, HoldingsBlock> = new Map(),
): InstrumentListItem[] {
  const held = new Map<string, Decimal>();
  const valued = new Map<string, Decimal>();

  for (const position of positions) {
    held.set(position.instrumentId, new Decimal(position.quantity));

    const marketValue = marketValues.get(position.instrumentId);
    if (marketValue?.marketValue != null) {
      valued.set(position.instrumentId, new Decimal(marketValue.marketValue));
    }
  }

  const items = instruments.map((instrument) => {
    const [leaf] = resolveIntrinsic(instrument);
    const exposure = effectiveExposure(instrument);
    const quantity = held.get(instrument.id) ?? new Decimal(0);
    const value = valued.get(instrument.id);
    const composition = holdings.get(instrument.id) ?? [];
    const times = candleTimes.get(instrument.id) ?? [];
    const covered = composition.reduce(
      (sum, h) => sum.plus(new Decimal(h.weight)),
      new Decimal(0),
    );

    return {
      id: instrument.id,
      name: instrument.name,
      type: instrument.type,
      quoteSymbol: instrument.quoteSymbol ?? null,
      exposureKind: instrument.exposureKind ?? null,
      exposure,
      exposureLeafId: instrument.exposureLeafId ?? null,
      ter: instrument.ter ?? null,
      hedgedToBase: instrument.hedgedToBase ?? false,
      thesis: instrument.thesis,
      resolvesTo: leaf ? leaf.leaf : null,
      isExplicit: exposure.source === "user",
      quantity: quantity.toFixed(),
      isClosed: quantity.isZero(),
      value: value ? value.toFixed(2) : null,
      holdingsCount: composition.length,
      holdingsCovered: composition.length > 0 ? covered.toString() : null,
      holdingsAsOf: blocks.get(instrument.id)?.asOf ?? null,
      holdingsAsOfInferred: blocks.get(instrument.id)?.asOfInferred ?? false,
      holdingsSignature:
        composition.length > 0 ? holdingsSignature(composition) : null,
      obsoleteVenues: hasObsoleteVenue(composition),
      historyStart: times[0]?.toISOString() ?? null,
      historyCount: times.length,
      coarseHistory: isCoarseSeries(times),
      noDailyHistory:
        instrument.quoteSymbol != null && !dailyHistoryIds.has(instrument.id),
    };
  });

  return items.sort((a, b) => {
    const diff = new Decimal(b.value ?? 0).comparedTo(
      new Decimal(a.value ?? 0),
    );
    return diff !== 0 ? diff : a.name.localeCompare(b.name, tag);
  });
}

export function needsMapping(
  items: readonly InstrumentListItem[],
): InstrumentListItem[] {
  return items.filter(
    (i) => !i.isExplicit && i.resolvesTo?.kind === "UNRESOLVED",
  );
}

export interface StoredSeries {
  count: number;
  start: string | null;
}

export function seriesAfterReplace(
  before: StoredSeries,
  outcome: { written: number; removed: number; first: string },
): { count: number; start: string } {
  const count = before.count - outcome.removed + outcome.written;
  const older = before.start;
  const keptOlder =
    count > outcome.written &&
    older !== null &&
    new Date(older).getTime() < new Date(outcome.first).getTime();
  return { count, start: keptOlder ? older : outcome.first };
}
