import "dotenv/config";

import { argv, exit } from "node:process";

import Decimal from "decimal.js";

import { MarketDataRouter } from "~/adapters/marketdata";
import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
  PrismaPriceRepository,
  prisma,
} from "~/adapters/persistence";
import { replaceQuoteHistory } from "~/lib/price-history";
import { isHistoryRange, rangeSince } from "~/lib/prices-backfill";
import { clearQuoteSymbol } from "~/lib/quote-symbol";
import { checkQuoteAgainstLedger } from "~/lib/symbol-check";

import { ensureRatesNow } from "~/lib/fx-sync.server";

import { openDatabase } from "./lib/open-database";
import { printRateConflicts } from "./lib/rate-conflicts";
import { loadResidence } from "~/lib/residence.server";

const USAGE = `Usage:
  pnpm prices:map <ISIN>                    show the current quote symbol
  pnpm prices:map <ISIN> <SYMBOL> [range]   set the symbol and replace the history
                                            (e.g. VWCE.DE, BTC-EUR; range 1y|2y|5y|10y|max)
  pnpm prices:map <ISIN> --clear            remove the quote symbol and its prices`;

async function preview(symbol: string, instrumentId: string): Promise<void> {
  try {
    const check = await checkQuoteAgainstLedger(
      new MarketDataRouter(),
      await new PrismaLedgerRepository().list(),
      instrumentId,
      symbol,
      ensureRatesNow,
      (await loadResidence()).jurisdiction,
    );
    if (!check) {
      console.log(
        `  ⚠ no quote returned for ${symbol} — try another venue (.MI, .PA, .F).`,
      );
      return;
    }

    const stale = check.fresh
      ? ""
      : "  ⚠ STALE timestamp — likely the wrong/illiquid venue";
    console.log(
      `  → ${check.name ?? "(no name)"}: ${check.price} ${check.currency} @ ${check.asOf}${stale}`,
    );
    for (const trade of check.trades) {
      const pct = new Decimal(trade.deviation).mul(100).toFixed(1);
      console.log(
        `  → ${trade.ts.slice(0, 10)}: traded at ${trade.traded}, closed at ${trade.close} (${pct}%)${trade.off ? "  ⚠" : ""}`,
      );
    }
    if (check.tradesOff) {
      console.log(
        "  ⚠ your trades and this symbol's closes disagree: likely the wrong venue or share class.",
      );
    }
    if (check.rateSeries === "published") {
      console.log(
        `  → quotes in ${check.currency}: valued in euros at the ECB rate; the closes above are converted at the rate of each trade's day.`,
      );
    }
    if (check.rateSeries === "none") {
      console.log(
        `  ⚠ quotes in ${check.currency}: the ECB publishes no rates for it, so the history will be refused. Pick a line on another venue.`,
      );
    }
    if (check.rateSeries === "unavailable") {
      console.log(
        `  ⚠ quotes in ${check.currency}: the ECB could not be reached, so its rates are unknown. Try again later.`,
      );
    }
    console.log(
      `  → implied value: ${check.quantity} units = ${check.impliedValue} ${check.currency}`,
    );
    if (check.closed) {
      console.log(
        "  ⚠ position is closed (0 units held) — a zero implied value can't sanity-check this symbol against what you paid, so verify the venue by hand.",
      );
    }
  } catch {
    console.log("  (could not fetch a preview price — check your connection)");
  }
}

async function main(): Promise<void> {
  await openDatabase();
  const [id, symbolArg] = argv.slice(2);
  if (!id) {
    console.error(USAGE);
    exit(1);
  }

  const repo = new PrismaInstrumentRepository();
  const instrument = await repo.get(id);
  if (!instrument) {
    console.error(`No instrument found with id "${id}".`);
    exit(1);
  }

  if (symbolArg === undefined) {
    console.log(
      `${instrument.id}  ${instrument.name}\n  quoteSymbol: ${instrument.quoteSymbol ?? "(none)"}`,
    );
    return;
  }

  if (symbolArg === "--clear") {
    const removed = await clearQuoteSymbol(
      repo,
      new PrismaPriceRepository(),
      id,
    );
    console.log(
      `${instrument.id}  ${instrument.name}
  quoteSymbol: (cleared), ${removed} price snapshot(s) removed`,
    );
    return;
  }

  const prices = new PrismaPriceRepository();
  const rangeArg = argv.slice(2).find((arg) => isHistoryRange(arg));
  const earliest = (await prices.candleTimes()).get(id)?.[0] ?? null;
  const range = rangeArg ?? rangeSince(earliest, new Date());

  await preview(symbolArg, id);

  const outcome = await replaceQuoteHistory(
    {
      instruments: repo,
      prices,
      provider: new MarketDataRouter(),
      rates: ensureRatesNow,
      zone: (await loadResidence()).calendarZone,
    },
    { instrumentId: id, symbol: symbolArg, range },
  );

  if (!outcome.ok) {
    const why =
      outcome.reason === "no-rate-series"
        ? `history is in ${outcome.currency}, which the ECB publishes no rates for`
        : outcome.reason === "rates-unavailable"
          ? `history is in ${outcome.currency} and the ECB could not be reached`
          : outcome.reason === "unavailable"
            ? "the price source could not be reached"
            : "no daily history returned";
    console.error(`
${symbolArg}: ${why}. Nothing was changed.`);
    exit(1);
  }

  console.log(
    `${instrument.id}  ${instrument.name}
  quoteSymbol: ${symbolArg}
  ${outcome.removed} old snapshot(s) replaced by ${outcome.written} (${range}, ${outcome.first.slice(0, 10)} → ${outcome.last.slice(0, 10)})${outcome.live ? "" : ", no fresh quote today"}`,
  );
  printRateConflicts(outcome.rateConflicts);
}

main()
  .catch((error: unknown) => {
    console.error(
      "\nMapping failed:",
      error instanceof Error ? error.message : error,
    );
    exit(1);
  })
  .finally(() => prisma.$disconnect());
