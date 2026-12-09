import {
  CsvFileError,
  InvalidLedgerEventError,
  KrakenBalanceMismatchError,
  KrakenCsvAdapter,
  KrakenLegacyExportError,
  TradeRepublicCsvAdapter,
  detectBroker,
  persistBatch,
  previewBatch,
  type Broker,
  type MappedBatch,
} from "~/adapters/ingestion";
import { MarketDataRouter } from "~/adapters/marketdata";
import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
  PrismaPriceRepository,
  PrismaPriceSyncRepository,
} from "~/adapters/persistence";
import type { HistoryRange } from "~/core/ports";
import { computePositions } from "~/core/projections";

import { createFormat, type Format } from "./format";
import { copyFor, type Copy } from "./i18n";
import type { Locale } from "./locale";
import {
  cryptoCodeOf,
  noDailyHistoryMessage,
  noQuoteMessage,
  unpricedAssetIds,
  suggestedQuoteSymbol,
  type IngestPreview,
  type IngestResult,
  type PendingMapping,
  type PriceFillResult,
} from "./ingest";
import { fileErrorMessage } from "./discards";
import { type RateConflict, uniqueConflicts } from "./fx-sync";
import { ensureRatesNow } from "./fx-sync.server";
import { planWithRates, type PlannedBatch } from "./ingest-rates";
import { backfillInstruments } from "./prices-backfill";
import { loadRateBook } from "./rate-book.server";
import { inTurn } from "./in-turn";
import {
  failedSync,
  syncInstrumentPrices,
  haltsSync,
  syncProblemOf,
  type SyncProblem,
} from "./prices-sync";
import { replaceQuoteHistory, type ReplaceOutcome } from "./price-history";
import { assignQuoteSymbol } from "./quote-symbol";
import {
  checkQuoteAgainstLedger,
  heldQuantity,
  type SymbolCheck,
} from "./symbol-check";
import { loadResidence } from "./residence.server";

export type * from "./ingest";

export class IngestError extends Error {}

async function plan(
  t: Copy,
  f: Format,
  csv: string,
): Promise<{ broker: Broker } & PlannedBatch> {
  const broker = detectBroker(csv);
  if (!broker) throw new IngestError(t.ingest.unknownBroker);

  const instruments = new PrismaInstrumentRepository();
  const ledger = new PrismaLedgerRepository();
  const { calendarZone } = await loadResidence();
  const adapter =
    broker === "kraken"
      ? new KrakenCsvAdapter(
          instruments,
          ledger,
          calendarZone,
          new PrismaPriceRepository(),
          loadRateBook,
        )
      : new TradeRepublicCsvAdapter(ledger, calendarZone, loadRateBook);

  try {
    return {
      broker,
      ...(await planWithRates(() => adapter.plan(csv), ensureRatesNow)),
    };
  } catch (error) {
    if (error instanceof InvalidLedgerEventError) {
      throw new IngestError(
        t.ingest.invalidEvent(
          f.formatCalendarDate(error.date),
          error.type,
          error.currency,
        ),
      );
    }
    if (error instanceof CsvFileError) {
      throw new IngestError(fileErrorMessage(t, f, broker, error));
    }
    if (error instanceof KrakenLegacyExportError) {
      throw new IngestError(t.ingest.krakenLegacyExport);
    }
    if (error instanceof KrakenBalanceMismatchError) {
      throw new IngestError(
        t.ingest.krakenBalanceMismatch(
          error.asset,
          error.wallet,
          error.at === null ? (error.date ?? "") : f.formatInstant(error.at),
        ),
      );
    }
    throw error;
  }
}

async function readerFor(locale: Locale): Promise<{ t: Copy; f: Format }> {
  const { displayZone } = await loadResidence();
  return { t: copyFor(locale), f: createFormat(locale, displayZone) };
}

export async function previewIngest(
  locale: Locale,
  csv: string,
): Promise<IngestPreview> {
  const { t, f } = await readerFor(locale);
  const { broker, batch, rateConflicts } = await plan(t, f, csv);
  const summary = await previewBatch(new PrismaLedgerRepository(), batch);
  return { broker, summary, rateConflicts };
}

export async function commitIngest(
  locale: Locale,
  csv: string,
): Promise<IngestResult> {
  const { t, f } = await readerFor(locale);
  const { broker, batch, rateConflicts } = await plan(t, f, csv);
  const summary = await persistBatch(new PrismaLedgerRepository(), batch);

  return {
    broker,
    summary,
    rateConflicts,
    pending: await pendingMappings(batch),
    retryIds: unpricedAssetIds(summary),
  };
}

async function pendingMappings(batch: MappedBatch): Promise<PendingMapping[]> {
  if (batch.instruments.length === 0) return [];

  const touched = new Set(batch.instruments.map((i) => i.id));
  const [stored, events, { jurisdiction }] = await Promise.all([
    new PrismaInstrumentRepository().list(),
    new PrismaLedgerRepository().list(),
    loadResidence(),
  ]);
  const positions = computePositions(events, jurisdiction);

  return stored
    .filter((i) => touched.has(i.id) && !i.quoteSymbol)
    .map((i) => ({
      instrumentId: i.id,
      name: i.name,
      quantity: heldQuantity(positions, i.id),
      suggested: suggestedQuoteSymbol(i),
      cryptoCode: cryptoCodeOf(i),
    }));
}

export async function checkQuoteSymbol(
  t: Copy,
  instrumentId: string,
  symbol: string,
): Promise<SymbolCheck> {
  const check = await checkQuoteAgainstLedger(
    new MarketDataRouter(),
    await new PrismaLedgerRepository().list(),
    instrumentId,
    symbol,
    ensureRatesNow,
    (await loadResidence()).jurisdiction,
  );
  if (!check) {
    throw new IngestError(
      noQuoteMessage(t, await cryptoCodeFor(instrumentId), symbol),
    );
  }
  return check;
}

export async function mapQuoteSymbol(
  t: Copy,
  instrumentId: string,
  symbol: string,
): Promise<RateConflict[]> {
  const result = await assignQuoteSymbol(
    new PrismaInstrumentRepository(),
    new PrismaPriceRepository(),
    new MarketDataRouter(),
    instrumentId,
    symbol,
    ensureRatesNow,
    (await loadResidence()).calendarZone,
  );
  if (result.ok) return result.rateConflicts;
  switch (result.reason) {
    case "has-history":
      throw new IngestError(t.ingest.map.hasHistory);
    case "no-quote":
      throw new IngestError(
        noQuoteMessage(t, await cryptoCodeFor(instrumentId), symbol),
      );
    case "no-rate-series":
      throw new IngestError(t.fx.noRateSeries(result.currency));
    case "rates-unavailable":
      throw new IngestError(t.fx.sync.unavailable);
    case "no-history":
      throw new IngestError(
        noDailyHistoryMessage(t, await cryptoCodeFor(instrumentId)),
      );
  }
}

async function cryptoCodeFor(instrumentId: string): Promise<string | null> {
  const instrument = await new PrismaInstrumentRepository().get(instrumentId);
  return instrument ? cryptoCodeOf(instrument) : null;
}

export async function replaceHistory(
  instrumentId: string,
  symbol: string,
  range: HistoryRange,
): Promise<ReplaceOutcome> {
  return replaceQuoteHistory(
    {
      instruments: new PrismaInstrumentRepository(),
      prices: new PrismaPriceRepository(),
      provider: new MarketDataRouter(),
      rates: ensureRatesNow,
      zone: (await loadResidence()).calendarZone,
    },
    { instrumentId, symbol, range },
  );
}

export async function fillPrices(
  instrumentIds: readonly string[],
  range: HistoryRange,
): Promise<PriceFillResult> {
  const instruments = new PrismaInstrumentRepository();
  const prices = new PrismaPriceRepository();
  const provider = new MarketDataRouter();
  const checks = new PrismaPriceSyncRepository();
  const { calendarZone } = await loadResidence();

  const wanted = new Set(instrumentIds);
  const targets = (await instruments.list()).flatMap((i) =>
    wanted.has(i.id) && i.quoteSymbol
      ? [{ id: i.id, name: i.name, quoteSymbol: i.quoteSymbol }]
      : [],
  );

  const backfilled = await backfillInstruments(
    provider,
    prices,
    targets,
    range,
    ensureRatesNow,
    calendarZone,
  );

  for (const report of backfilled) {
    if (report.unavailable) {
      console.error(
        "Price backfill failed",
        report.instrumentId,
        report.unavailable,
      );
    }
  }
  const refused = new Set(
    backfilled.filter((r) => r.noRateSeries).map((r) => r.instrumentId),
  );
  const unreachable = new Set(
    backfilled.filter((r) => r.unavailable).map((r) => r.instrumentId),
  );
  const unrated = new Set(
    backfilled.filter((r) => r.ratesUnavailable).map((r) => r.instrumentId),
  );
  const synced = await inTurn(
    targets.filter(
      (t) => !refused.has(t.id) && !unreachable.has(t.id) && !unrated.has(t.id),
    ),
    (target) =>
      syncInstrumentPrices(
        {
          instruments,
          prices,
          provider,
          rates: ensureRatesNow,
          checks,
          zone: calendarZone,
        },
        target,
      ),
    {
      onError: (error, target) => {
        if (haltsSync(error)) throw error;
        console.error("Price sync failed", target.id, error);
        return failedSync(target, syncProblemOf(error));
      },
    },
  );
  for (const step of synced) {
    if (step.problem === "unavailable") unreachable.add(step.instrumentId);
  }
  const count = (problem: SyncProblem) =>
    synced.filter((s) => s.problem === problem).length;

  return {
    backfilled,
    candles: backfilled.reduce((sum, report) => sum + report.written, 0),
    synced: synced.filter((s) => s.live).length,
    stale: count("stale"),
    noQuote: count("no-quote"),
    noRateSeries: refused.size,
    unavailable: targets
      .filter((t) => unreachable.has(t.id))
      .map((t) => t.name),
    ratesUnavailable: targets
      .filter((t) => unrated.has(t.id))
      .map((t) => t.name),
    rateConflicts: uniqueConflicts([
      ...backfilled.map((report) => report.rateConflicts),
      ...synced.map((step) => step.rateConflicts),
    ]),
  };
}
