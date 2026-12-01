import { importRewrite, type LedgerEvent } from "../../app/core/domain";
import {
  ledgerDedupKey,
  type ImportBatch,
  type InstrumentRepository,
  type LedgerEventFilter,
  type LedgerRepository,
} from "../../app/core/ports";

const keyOf = (event: LedgerEvent): string | null =>
  event.externalId ? ledgerDedupKey(event.source, event.externalId) : null;

export class MemoryLedgerRepository implements LedgerRepository {
  appended: LedgerEvent[] = [];

  constructor(
    public instruments: Pick<InstrumentRepository, "upsert"> | null = null,
  ) {}

  async stored(
    events: readonly LedgerEvent[],
  ): Promise<Map<string, LedgerEvent>> {
    const wanted = new Set(events.map(keyOf));
    const found = new Map<string, LedgerEvent>();
    for (const row of this.appended) {
      const key = keyOf(row);
      if (key !== null && wanted.has(key)) found.set(key, row);
    }
    return found;
  }

  async append(events: readonly LedgerEvent[]) {
    const held = new Set(this.appended.map(keyOf));
    let inserted = 0;
    for (const event of events) {
      const key = keyOf(event);
      if (key !== null && held.has(key)) continue;
      if (key !== null) held.add(key);
      this.appended.push(event);
      inserted += 1;
    }
    return { inserted, skipped: events.length - inserted };
  }

  async importBatch({
    instruments,
    events,
  }: ImportBatch): Promise<Map<string, LedgerEvent>> {
    await this.instruments?.upsert(instruments);
    const before = await this.stored(events);
    await this.append(events);
    this.appended = this.appended.map((row) => {
      const key = keyOf(row);
      const incoming =
        key === null || !before.has(key)
          ? undefined
          : events.find((event) => keyOf(event) === key);
      if (!incoming) return row;
      const patch = importRewrite(row, incoming);
      return Object.keys(patch).length === 0
        ? row
        : ({ ...row, ...patch } as LedgerEvent);
    });
    return before;
  }

  async list(filter?: LedgerEventFilter): Promise<LedgerEvent[]> {
    return filter?.instrumentId
      ? this.appended.filter(
          (event) =>
            "instrumentId" in event &&
            event.instrumentId === filter.instrumentId,
        )
      : this.appended;
  }
}
