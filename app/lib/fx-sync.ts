import { dayOf, shiftDay } from "~/core/calendar";
import { BASE_CURRENCY } from "~/core/domain";
import { ecbFetchFrom, type EcbHold, type RateBook } from "~/core/fx";

import type { Copy } from "./i18n";
import type {
  FxRate,
  FxRateProvider,
  FxRepository,
  FxSeries,
} from "~/core/ports";

export const FIRST_USE_MARGIN_DAYS = 7;
export const UNUSED_LOOKBACK_DAYS = 30;

export interface FxSyncDeps {
  repository: Pick<
    FxRepository,
    "save" | "firstDay" | "lastDay" | "markChecked"
  >;
  provider: FxRateProvider;
  currencies: readonly string[];
  firstUse: ReadonlyMap<string, string>;
  now?: Date;
  zone: string;
  hold?: EcbHold;
}

export type FxSyncOutcome =
  | {
      quote: string;
      status: "written";
      from: string;
      inserted: number;
      unchanged: number;
      lastDay: string | null;
    }
  | {
      quote: string;
      status: "conflict";
      conflicts: { stored: FxRate; incoming: FxRate }[];
    }
  | { quote: string; status: "current"; lastDay: string | null }
  | { quote: string; status: "held"; lastDay: string | null }
  | { quote: string; status: "unavailable"; error: unknown };

export interface FxSyncResult {
  outcomes: FxSyncOutcome[];
  inserted: number;
  conflicted: string[];
  unavailable: string[];
}

export function firstUseByCurrency(
  uses: Iterable<{ currency: string; at: Date }>,
  zone: string,
): Map<string, string> {
  const first = new Map<string, string>();
  for (const { currency, at } of uses) {
    if (currency === BASE_CURRENCY) continue;
    const day = dayOf(at, zone);
    const held = first.get(currency);
    if (held === undefined || day < held) first.set(currency, day);
  }
  return new Map([...first].sort(([a], [b]) => (a < b ? -1 : 1)));
}

export async function syncFxRates(deps: FxSyncDeps): Promise<FxSyncResult> {
  const { repository, provider } = deps;
  const now = deps.now ?? new Date();
  const today = dayOf(now, deps.zone);
  const outcomes: FxSyncOutcome[] = [];

  for (const quote of deps.currencies) {
    const series: FxSeries = {
      source: provider.source,
      base: provider.base,
      quote,
    };
    const used = deps.firstUse.get(quote);
    const needed = used
      ? shiftDay(used, -FIRST_USE_MARGIN_DAYS)
      : shiftDay(today, -UNUSED_LOOKBACK_DAYS);
    const stored = {
      first: await repository.firstDay(series),
      last: await repository.lastDay(series),
    };
    const from = ecbFetchFrom({
      needed,
      firstUse: used ?? null,
      stored,
      now,
    });
    if (from === null) {
      outcomes.push({ quote, status: "current", lastDay: stored.last });
      continue;
    }
    if (deps.hold?.holds(quote, now)) {
      outcomes.push({ quote, status: "held", lastDay: stored.last });
      continue;
    }

    let rates: FxRate[];
    try {
      rates = await provider.getRates(quote, from, today);
    } catch (error) {
      outcomes.push({ quote, status: "unavailable", error });
      continue;
    }
    await repository.markChecked(series);
    deps.hold?.answered(quote, newestDay(rates), now);

    const saved = await repository.save(series, rates);
    if (saved.conflicts.length > 0) {
      outcomes.push({ quote, status: "conflict", conflicts: saved.conflicts });
      continue;
    }
    outcomes.push({
      quote,
      status: "written",
      from,
      inserted: saved.inserted,
      unchanged: saved.unchanged,
      lastDay: await repository.lastDay(series),
    });
  }

  return {
    outcomes,
    inserted: outcomes.reduce(
      (sum, o) => sum + (o.status === "written" ? o.inserted : 0),
      0,
    ),
    conflicted: outcomes
      .filter((o) => o.status === "conflict")
      .map((o) => o.quote),
    unavailable: outcomes
      .filter((o) => o.status === "unavailable")
      .map((o) => o.quote),
  };
}

function newestDay(rates: readonly FxRate[]): string | null {
  let newest: string | null = null;
  for (const { day } of rates)
    if (newest === null || day > newest) newest = day;
  return newest;
}

export interface RateConflict {
  currency: string;
  day: string;
  stored: string;
  incoming: string;
}

export function uniqueConflicts(
  lists: Iterable<readonly RateConflict[]>,
): RateConflict[] {
  const seen = new Map<string, RateConflict>();
  for (const list of lists) {
    for (const c of list) {
      const key = `${c.currency} ${c.day}`;
      if (!seen.has(key)) seen.set(key, c);
    }
  }
  return [...seen.values()];
}

export interface EnsuredRates {
  book: RateBook;
  unavailable: string[];
  conflicts?: RateConflict[];
}

export type EnsureRates = (
  needs: ReadonlyMap<string, string>,
) => Promise<EnsuredRates>;

export interface EnsureRatesDeps {
  repository: Pick<
    FxRepository,
    "save" | "firstDay" | "lastDay" | "markChecked" | "book"
  >;
  provider: FxRateProvider;
  now?: Date;
  zone: string;
  hold?: EcbHold;
}

export async function ensureRates(
  deps: EnsureRatesDeps,
  needs: ReadonlyMap<string, string>,
): Promise<EnsuredRates> {
  const currencies = [...needs.keys()]
    .filter((currency) => currency !== BASE_CURRENCY)
    .sort();
  if (currencies.length === 0) return { book: new Map(), unavailable: [] };

  const { unavailable, outcomes } = await syncFxRates({
    repository: deps.repository,
    provider: deps.provider,
    currencies,
    firstUse: needs,
    zone: deps.zone,
    ...(deps.now ? { now: deps.now } : {}),
    ...(deps.hold ? { hold: deps.hold } : {}),
  });
  return {
    book: await deps.repository.book(deps.provider.source, currencies),
    unavailable,
    conflicts: outcomes.flatMap((o) =>
      o.status === "conflict"
        ? o.conflicts.map(({ stored, incoming }) => ({
            currency: o.quote,
            day: stored.day,
            stored: stored.rate,
            incoming: incoming.rate,
          }))
        : [],
    ),
  };
}

export type RateSeries = "base" | "published" | "none" | "unavailable";

export function rateSeriesOf(
  ensured: EnsuredRates,
  currency: string,
): RateSeries {
  if (currency === BASE_CURRENCY) return "base";
  if ((ensured.book.get(currency)?.length ?? 0) > 0) return "published";
  return ensured.unavailable.includes(currency) ? "unavailable" : "none";
}

export interface FxSyncCounts {
  currencies: string[];
  inserted: number;
  conflicted: string[];
  unavailable: string[];
}

export interface FxSyncToast {
  ok: boolean;
  message: string;
  description?: string;
}

export function fxSyncToast(t: Copy, counts: FxSyncCounts): FxSyncToast {
  const copy = t.fx.sync;
  if (counts.currencies.length === 0) return { ok: true, message: copy.none };
  if (counts.unavailable.length === counts.currencies.length) {
    return { ok: false, message: copy.unavailable };
  }
  if (counts.conflicted.length > 0) {
    return { ok: false, message: copy.conflict(counts.conflicted) };
  }
  const message =
    counts.inserted > 0 ? copy.added(counts.inserted) : copy.upToDate;
  return counts.unavailable.length === 0
    ? { ok: true, message }
    : {
        ok: false,
        message,
        description: `${copy.unavailable} (${counts.unavailable.join(", ")})`,
      };
}
