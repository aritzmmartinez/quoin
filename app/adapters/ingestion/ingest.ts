import { ZodError } from "zod";

import { dayOf } from "~/core/calendar";
import {
  fxSourceSchema,
  importRewrite,
  isUnconvertedForeign,
  ledgerEventWriteSchema,
  type Instrument,
  type LedgerEvent,
} from "~/core/domain";
import { ledgerDedupKey, type LedgerRepository } from "~/core/ports";

import type {
  DiscardDetail,
  DiscardReason,
  NoticeReason,
  RowError,
  RowErrorReason,
} from "./discard";
import { noRates, type RateAt } from "./fx";

export type {
  DiscardDetail,
  DiscardReason,
  NoticeReason,
  RowError,
} from "./discard";

export type DiscardCounts = Partial<Record<DiscardReason, number>>;
export type DiscardDetails = Partial<Record<DiscardReason, DiscardDetail[]>>;
export type NoticeDetails = Partial<Record<NoticeReason, DiscardDetail[]>>;

export type MappedItem =
  | { kind: "domain"; instrument: Instrument | null; event: LedgerEvent }
  | {
      kind: "discard";
      reason: DiscardReason;
      detail?: DiscardDetail;
      instrument?: Instrument;
      related?: readonly Instrument[];
    }
  | { kind: "notice"; reason: NoticeReason; detail: DiscardDetail };

export interface MappedBatch {
  total: number;
  failed: number;
  instruments: Instrument[];
  events: LedgerEvent[];
  operationOf: number[];
  discarded: DiscardCounts;
  discardedDetails: DiscardDetails;
  noticed: NoticeDetails;
  errors: RowError[];
  ratesNeeded: Map<string, string>;
}

export interface ImportSummary {
  total: number;
  imported: number;
  completed: number;
  corrected: number;
  duplicates: number;
  discarded: DiscardCounts;
  failed: number;
  discardedDetails: DiscardDetails;
  noticed: NoticeDetails;
  errors: RowError[];
  instruments: number;
}

export class InvalidLedgerEventError extends Error {
  constructor(
    readonly date: string,
    readonly type: string,
    readonly currency: string,
  ) {
    super(
      `A ${type} on ${date} in ${currency} breaks the ledger's FX rule; nothing was imported`,
    );
    this.name = "InvalidLedgerEventError";
  }
}

export class BatchBuilder {
  constructor(
    private readonly zone: string,
    private readonly rateAt: RateAt = noRates,
  ) {}

  private invalid: InvalidLedgerEventError | null = null;
  private readonly events: LedgerEvent[] = [];
  private readonly operationOf: number[] = [];
  private operations = 0;
  private readonly instruments = new Map<string, Instrument>();
  private readonly discarded: DiscardCounts = {};
  private readonly discardedDetails: DiscardDetails = {};
  private readonly noticed: NoticeDetails = {};
  private readonly errors: RowError[] = [];
  private readonly ratesNeeded = new Map<string, string>();

  add(item: MappedItem): void {
    this.addOperation([item]);
  }

  addOperation(items: readonly MappedItem[]): void {
    const operation = this.operations;
    this.operations += 1;

    const converted: MappedItem[] = [];
    for (const item of items) {
      if (item.kind !== "domain" || !isUnconvertedForeign(item.event)) {
        converted.push(item);
        continue;
      }
      const rate = this.rateAt(item.event.currency, item.event.ts);
      if (rate === null) {
        this.needRate(item.event.currency, dayOf(item.event.ts, this.zone));
        this.addDiscard(unratedDiscard(item), null);
        return;
      }
      converted.push({
        ...item,
        event: {
          ...item.event,
          fxSource: fxSourceSchema.parse(rate.source),
          fxRate: rate.rate,
          fxDirection: "QUOTE_PER_BASE",
          fxDate: rate.day,
        },
      });
    }

    let lead: { detail: DiscardDetail | undefined } | null = null;
    for (const item of converted) {
      if (item.kind === "discard") {
        lead = this.addDiscard(item, lead);
        continue;
      }
      if (
        item.kind === "domain" &&
        this.invalid === null &&
        !ledgerEventWriteSchema.safeParse(item.event).success
      ) {
        this.invalid = new InvalidLedgerEventError(
          dayOf(item.event.ts, this.zone),
          item.event.type,
          item.event.currency,
        );
      }
      this.addItem(item, operation);
    }
  }

  addNotice(reason: NoticeReason, detail: DiscardDetail): void {
    const list = this.noticed[reason] ?? [];
    list.push(detail);
    this.noticed[reason] = list;
  }

  private addDiscard(
    item: Extract<MappedItem, { kind: "discard" }>,
    lead: { detail: DiscardDetail | undefined } | null,
  ): { detail: DiscardDetail | undefined } {
    for (const instrument of [item.instrument, ...(item.related ?? [])]) {
      if (instrument) this.instruments.set(instrument.id, instrument);
    }
    if (lead) {
      if (lead.detail && item.detail) {
        lead.detail.rows = [...(lead.detail.rows ?? []), item.detail];
      }
      return lead;
    }
    this.discarded[item.reason] = (this.discarded[item.reason] ?? 0) + 1;
    const detail = item.detail && { ...item.detail };
    if (detail) {
      const list = this.discardedDetails[item.reason] ?? [];
      list.push(detail);
      this.discardedDetails[item.reason] = list;
    }
    return { detail };
  }

  private addItem(
    item: Exclude<MappedItem, { kind: "discard" }>,
    operation: number,
  ): void {
    if (item.kind === "notice") {
      this.addNotice(item.reason, item.detail);
      return;
    }
    if (item.instrument) {
      this.instruments.set(item.instrument.id, item.instrument);
    }
    this.events.push(item.event);
    this.operationOf.push(operation);
  }

  private needRate(currency: string, day: string): void {
    const held = this.ratesNeeded.get(currency);
    if (held === undefined || day < held) this.ratesNeeded.set(currency, day);
  }

  addError(error: RowError, ...others: RowError[]): void {
    this.operations += 1;
    this.errors.push(others.length > 0 ? { ...error, rows: others } : error);
  }

  build(): MappedBatch {
    if (this.invalid) throw this.invalid;
    return {
      total: this.operations,
      failed: this.errors.length,
      instruments: [...this.instruments.values()],
      events: this.events,
      operationOf: this.operationOf,
      discarded: this.discarded,
      discardedDetails: this.discardedDetails,
      noticed: this.noticed,
      errors: this.errors,
      ratesNeeded: this.ratesNeeded,
    };
  }
}

export function rowErrorReason(error: unknown): RowErrorReason {
  if (error instanceof ZodError) {
    const fields = error.issues.map((issue) => issue.path[0]);
    return fields.includes("id") ? "missing-instrument" : "invalid-number";
  }
  if (error instanceof Error && error.message.startsWith("[DecimalError]"))
    return "invalid-number";
  return "unexpected";
}

function unratedDiscard(
  item: Extract<MappedItem, { kind: "domain" }>,
): Extract<MappedItem, { kind: "discard" }> {
  const { event } = item;
  const name = item.instrument?.name ?? null;
  return {
    kind: "discard",
    reason: "fx-unavailable",
    detail: {
      date: event.ts.toISOString(),
      type: event.type,
      subtype: null,
      instrument: name ? `${name} (${event.currency})` : event.currency,
    },
  };
}

export interface OperationCounts {
  imported: number;
  completed: number;
  corrected: number;
  duplicates: number;
}

export function countOperations(
  batch: MappedBatch,
  stored: ReadonlyMap<string, LedgerEvent>,
): OperationCounts {
  const operations = new Map<
    number,
    { stored: boolean; fresh: boolean; rewritten: boolean }
  >();
  batch.events.forEach((event, index) => {
    const operation = batch.operationOf[index] ?? index;
    const seen = operations.get(operation) ?? {
      stored: false,
      fresh: false,
      rewritten: false,
    };
    const before = event.externalId
      ? stored.get(ledgerDedupKey(event.source, event.externalId))
      : undefined;
    if (!before) seen.fresh = true;
    else {
      seen.stored = true;
      if (Object.keys(importRewrite(before, event)).length > 0) {
        seen.rewritten = true;
      }
    }
    operations.set(operation, seen);
  });
  const counts = { imported: 0, completed: 0, corrected: 0, duplicates: 0 };
  for (const { stored: some, fresh, rewritten } of operations.values()) {
    if (fresh) {
      if (some) counts.completed += 1;
      else counts.imported += 1;
    } else if (rewritten) counts.corrected += 1;
    else counts.duplicates += 1;
  }
  return counts;
}

export function operationsToWrite(
  counts: Pick<OperationCounts, "imported" | "completed" | "corrected">,
): number {
  return counts.imported + counts.completed + counts.corrected;
}

export function nothingToImport(counts: {
  total: number;
  duplicates: number;
}): "already-stored" | "nothing-to-save" {
  return counts.total > 0 && counts.duplicates === counts.total
    ? "already-stored"
    : "nothing-to-save";
}

export function writesLedger(
  counts: Pick<OperationCounts, "imported" | "completed" | "corrected">,
): boolean {
  return operationsToWrite(counts) > 0;
}

function summarize(batch: MappedBatch, counts: OperationCounts): ImportSummary {
  return {
    total: batch.total,
    imported: counts.imported,
    completed: counts.completed,
    corrected: counts.corrected,
    duplicates: counts.duplicates,
    discarded: batch.discarded,
    failed: batch.failed,
    discardedDetails: batch.discardedDetails,
    noticed: batch.noticed,
    errors: batch.errors,
    instruments: batch.instruments.length,
  };
}

export async function persistBatch(
  ledger: LedgerRepository,
  batch: MappedBatch,
): Promise<ImportSummary> {
  const stored = await ledger.importBatch({
    instruments: batch.instruments,
    events: batch.events,
  });
  return summarize(batch, countOperations(batch, stored));
}

export async function previewBatch(
  ledger: LedgerRepository,
  batch: MappedBatch,
): Promise<ImportSummary> {
  const stored = await ledger.stored(batch.events);
  return summarize(batch, countOperations(batch, stored));
}
