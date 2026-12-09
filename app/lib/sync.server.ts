import { hostname } from "node:os";

import {
  databasePath,
  installFile,
  installIdPath,
  raiseHighWater,
  SqliteSyncStore,
} from "~/adapters/persistence";
import { dayOf } from "~/core/calendar";
import type { Effect, Exchange, Resolutions } from "~/core/sync";

import { rateSeriesOf, type RateConflict } from "./fx-sync";
import { ensureRatesNow } from "./fx-sync.server";
import { replaceHistory } from "./ingest.server";
import { DEFAULT_HISTORY_RANGE } from "./prices-backfill";
import { isUnsupportedResidence, UNSUPPORTED_RESIDENCE } from "./residence";
import { loadResidence } from "./residence.server";
import {
  exportState,
  importState,
  type EffectOutcome,
  type ImportResult,
} from "./sync";

export const inDocker = () => process.env.QUOIN_RUNTIME === "docker";

export const defaultServerName = () => (inDocker() ? "Quoin" : hostname());

export async function exportSync(): Promise<Exchange> {
  const file = databasePath();
  const store = new SqliteSyncStore(file);
  try {
    const exchange = await exportState(store, new Date(), defaultServerName());
    const installPath = installIdPath(file);
    raiseHighWater(installFile(installPath), exchange.exportHlc, installPath);
    return exchange;
  } finally {
    store.close();
  }
}

export async function runEffect(effect: Effect): Promise<EffectOutcome> {
  try {
    return await attemptEffect(effect);
  } catch (error) {
    if (!isUnsupportedResidence(error)) throw error;
    return { effect, ok: false, reason: UNSUPPORTED_RESIDENCE };
  }
}

function logRateConflicts(conflicts: readonly RateConflict[] = []): void {
  for (const c of conflicts) console.error("Rate conflict", c.currency, c.day);
}

async function attemptEffect(effect: Effect): Promise<EffectOutcome> {
  if (effect.kind === "prices") {
    const outcome = await replaceHistory(
      effect.instrumentId,
      effect.symbol,
      DEFAULT_HISTORY_RANGE,
    );
    if (outcome.ok) logRateConflicts(outcome.rateConflicts);
    return outcome.ok
      ? { effect, ok: true }
      : { effect, ok: false, reason: outcome.reason };
  }

  const { calendarZone } = await loadResidence();
  const since = dayOf(new Date(effect.since), calendarZone);
  const ensured = await ensureRatesNow(new Map([[effect.currency, since]]));
  logRateConflicts(ensured.conflicts);
  const series = rateSeriesOf(ensured, effect.currency);
  return series === "published" || series === "base"
    ? { effect, ok: true }
    : {
        effect,
        ok: false,
        reason: series === "none" ? "no-rate-series" : "rates-unavailable",
      };
}

export async function importSync(
  raw: unknown,
  options: {
    dryRun: boolean;
    resolutions?: Resolutions;
    beforeApply?: (residence: string) => void;
  },
): Promise<ImportResult> {
  const store = new SqliteSyncStore();
  try {
    return await importState(
      {
        store,
        runEffect,
        ...(options.beforeApply ? { beforeApply: options.beforeApply } : {}),
        now: new Date(),
      },
      raw,
      {
        dryRun: options.dryRun,
        ...(options.resolutions ? { resolutions: options.resolutions } : {}),
      },
    );
  } finally {
    store.close();
  }
}
