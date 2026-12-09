import { importRewrite, type LedgerEvent } from "~/core/domain";
import {
  ledgerDedupKey,
  type ImportBatch,
  type LedgerEventFilter,
  type LedgerRepository,
} from "~/core/ports";

import { prisma } from "./db.server";
import type { Prisma } from "./generated/client";
import { upsertInstruments } from "./instrument-repository";
import { eventToCreateData, rowToEvent } from "./mappers";

const keyOf = (event: LedgerEvent): string | null =>
  event.externalId ? ledgerDedupKey(event.source, event.externalId) : null;

export const STORED_LOOKUP_CHUNK = 500;

export const IMPORT_TRANSACTION_TIMEOUT_MS = 60_000;

async function storedRows(
  client: Prisma.TransactionClient,
  events: readonly LedgerEvent[],
): Promise<Map<string, LedgerEvent>> {
  const bySource = new Map<string, Set<string>>();
  for (const event of events) {
    if (!event.externalId) continue;
    const ids = bySource.get(event.source) ?? new Set<string>();
    ids.add(event.externalId);
    bySource.set(event.source, ids);
  }

  const found = new Map<string, LedgerEvent>();
  for (const [source, ids] of bySource) {
    const list = [...ids];
    for (let i = 0; i < list.length; i += STORED_LOOKUP_CHUNK) {
      const rows = await client.ledgerEntry.findMany({
        where: {
          source,
          externalId: { in: list.slice(i, i + STORED_LOOKUP_CHUNK) },
        },
      });
      for (const row of rows) {
        found.set(
          ledgerDedupKey(row.source, row.externalId ?? ""),
          rowToEvent(row),
        );
      }
    }
  }
  return found;
}

function newEvents(
  events: readonly LedgerEvent[],
  stored: ReadonlyMap<string, LedgerEvent>,
): LedgerEvent[] {
  const seen = new Set<string>();
  return events.filter((event) => {
    const key = keyOf(event);
    if (key === null) return true;
    if (stored.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export class PrismaLedgerRepository implements LedgerRepository {
  async stored(
    events: readonly LedgerEvent[],
  ): Promise<Map<string, LedgerEvent>> {
    return storedRows(prisma, events);
  }

  async append(
    events: readonly LedgerEvent[],
  ): Promise<{ inserted: number; skipped: number }> {
    return prisma.$transaction(async (tx) => {
      const toInsert = newEvents(events, await storedRows(tx, events));
      if (toInsert.length > 0) {
        await tx.ledgerEntry.createMany({
          data: toInsert.map(eventToCreateData),
        });
      }
      return {
        inserted: toInsert.length,
        skipped: events.length - toInsert.length,
      };
    });
  }

  async importBatch({
    instruments,
    events,
  }: ImportBatch): Promise<Map<string, LedgerEvent>> {
    return prisma.$transaction(
      async (tx) => {
        await upsertInstruments(tx, instruments);
        const before = await storedRows(tx, events);
        const toInsert = newEvents(events, before);
        if (toInsert.length > 0) {
          await tx.ledgerEntry.createMany({
            data: toInsert.map(eventToCreateData),
          });
        }
        for (const event of events) {
          const key = keyOf(event);
          const stored = key === null ? undefined : before.get(key);
          if (!stored || !event.externalId) continue;
          const patch = importRewrite(stored, event);
          if (Object.keys(patch).length === 0) continue;
          await tx.ledgerEntry.updateMany({
            where: {
              source: event.source,
              externalId: event.externalId,
              ...guardOf(stored, patch),
            },
            data: patch,
          });
        }
        return before;
      },
      { timeout: IMPORT_TRANSACTION_TIMEOUT_MS },
    );
  }

  async list(filter?: LedgerEventFilter): Promise<LedgerEvent[]> {
    const rows = await prisma.ledgerEntry.findMany({
      where: { instrumentId: filter?.instrumentId },
      orderBy: { ts: "asc" },
    });
    return rows.map(rowToEvent);
  }
}

function guardOf(
  stored: LedgerEvent,
  patch: Record<string, string>,
): Record<string, string> {
  const current = stored as unknown as Record<string, string | undefined>;
  const guard: Record<string, string> = {};
  for (const field of Object.keys(patch)) {
    const value = current[field];
    if (value !== undefined) guard[field] = value;
  }
  return guard;
}
