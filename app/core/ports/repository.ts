import type { Instrument, LedgerEvent } from "../domain";

export interface LedgerEventFilter {
  instrumentId?: string;
}

export function ledgerDedupKey(source: string, externalId: string): string {
  return `${source}::${externalId}`;
}

export interface ImportBatch {
  instruments: readonly Instrument[];
  events: readonly LedgerEvent[];
}

export interface LedgerRepository {
  append(
    events: readonly LedgerEvent[],
  ): Promise<{ inserted: number; skipped: number }>;
  list(filter?: LedgerEventFilter): Promise<LedgerEvent[]>;
  stored(events: readonly LedgerEvent[]): Promise<Map<string, LedgerEvent>>;
  importBatch(batch: ImportBatch): Promise<Map<string, LedgerEvent>>;
}
