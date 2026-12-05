import {
  instrumentSchema,
  ledgerEventSchema,
  ledgerEventWriteSchema,
  type Instrument,
  type LedgerEvent,
} from "~/core/domain";

export interface LedgerEntryRow {
  id: string;
  ts: Date;
  type: string;
  instrumentId: string | null;
  quantity: string | null;
  price: string | null;
  grossAmount: string;
  fees: string;
  taxWithheld: string;
  currency: string;
  fxSource: string;
  fxDate: string | null;
  fxRate: string | null;
  fxDirection: string | null;
  originalAmount: string | null;
  originalCurrency: string | null;
  valuationSource: string | null;
  linkId: string | null;
  linkKind: string | null;
  account: string;
  source: string;
  externalId: string | null;
  note: string | null;
  funding: string;
}

export type LedgerEntryCreateData = Omit<LedgerEntryRow, never>;

export function rowToEvent(row: LedgerEntryRow): LedgerEvent {
  const base = {
    id: row.id,
    ts: row.ts,
    currency: row.currency,
    fxSource: row.fxSource,
    fxDate: row.fxDate,
    fxRate: row.fxRate,
    fxDirection: row.fxDirection,
    originalAmount: row.originalAmount,
    originalCurrency: row.originalCurrency,
    valuationSource: row.valuationSource,
    linkId: row.linkId,
    linkKind: row.linkKind,
    account: row.account,
    source: row.source,
    externalId: row.externalId,
    note: row.note,
  };

  switch (row.type) {
    case "BUY":
    case "SELL":
      return ledgerEventSchema.parse({
        ...base,
        type: row.type,
        instrumentId: row.instrumentId,
        quantity: row.quantity,
        price: row.price,
        grossAmount: row.grossAmount,
        fees: row.fees,
        funding: row.funding,
      });
    case "DIVIDEND":
      return ledgerEventSchema.parse({
        ...base,
        type: "DIVIDEND",
        instrumentId: row.instrumentId,
        grossAmount: row.grossAmount,
        taxWithheld: row.taxWithheld,
        funding: row.funding,
      });
    case "DEPOSIT":
    case "WITHDRAWAL":
      return ledgerEventSchema.parse({
        ...base,
        type: row.type,
        grossAmount: row.grossAmount,
      });
    case "INTEREST":
      return ledgerEventSchema.parse({
        ...base,
        type: "INTEREST",
        grossAmount: row.grossAmount,
        taxWithheld: row.taxWithheld,
      });
    default:
      throw new Error(`Unknown ledger entry type: "${row.type}"`);
  }
}

export function eventToCreateData(event: LedgerEvent): LedgerEntryCreateData {
  ledgerEventWriteSchema.parse(event);
  const base = {
    id: event.id,
    ts: event.ts,
    currency: event.currency,
    fxSource: event.fxSource ?? "IDENTITY",
    fxDate: event.fxDate ?? null,
    fxRate: event.fxRate ?? null,
    fxDirection: event.fxDirection ?? null,
    originalAmount: event.originalAmount ?? event.grossAmount,
    originalCurrency: event.originalCurrency ?? event.currency,
    valuationSource: event.valuationSource ?? null,
    linkId: event.linkId ?? null,
    linkKind: event.linkKind ?? null,
    account: event.account,
    source: event.source,
    externalId: event.externalId ?? null,
    note: event.note ?? null,
  };

  switch (event.type) {
    case "BUY":
    case "SELL":
      return {
        ...base,
        type: event.type,
        instrumentId: event.instrumentId,
        quantity: event.quantity,
        price: event.price,
        grossAmount: event.grossAmount,
        fees: event.fees,
        taxWithheld: "0",
        funding: event.funding ?? "CASH",
      };
    case "DIVIDEND":
      return {
        ...base,
        type: "DIVIDEND",
        instrumentId: event.instrumentId,
        quantity: null,
        price: null,
        grossAmount: event.grossAmount,
        fees: "0",
        taxWithheld: event.taxWithheld,
        funding: event.funding ?? "CASH",
      };
    case "DEPOSIT":
    case "WITHDRAWAL":
    case "INTEREST":
      return {
        ...base,
        type: event.type,
        instrumentId: null,
        quantity: null,
        price: null,
        grossAmount: event.grossAmount,
        fees: "0",
        taxWithheld: event.type === "INTEREST" ? event.taxWithheld : "0",
        funding: "CASH",
      };
  }
}

export interface InstrumentRow {
  id: string;
  name: string;
  type: string;
  assetClass: string | null;
  quoteSymbol: string | null;
  exposureKind: string | null;
  exposureLeafId: string | null;
  ter: string | null;
  hedgedToBase: boolean;
  thesis: string | null;
}

export type InstrumentWriteData = Omit<
  InstrumentRow,
  | "quoteSymbol"
  | "exposureKind"
  | "exposureLeafId"
  | "ter"
  | "hedgedToBase"
  | "thesis"
>;

export function rowToInstrument(row: InstrumentRow): Instrument {
  return instrumentSchema.parse({
    id: row.id,
    name: row.name,
    type: row.type,
    assetClass: row.assetClass,
    quoteSymbol: row.quoteSymbol ?? null,
    exposureKind: row.exposureKind ?? null,
    exposureLeafId: row.exposureLeafId ?? null,
    ter: row.ter ?? null,
    hedgedToBase: row.hedgedToBase,
    thesis: row.thesis,
  });
}

export function instrumentToWriteData(
  instrument: Instrument,
): InstrumentWriteData {
  return {
    id: instrument.id,
    name: instrument.name,
    type: instrument.type,
    assetClass: instrument.assetClass ?? null,
  };
}
