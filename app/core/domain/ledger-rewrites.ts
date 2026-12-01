import Decimal from "decimal.js";

import { KRAKEN_SOURCE, TRADE_REPUBLIC_SOURCE } from "./ledger";

export type RewritableField = "funding" | "taxWithheld";

export interface LedgerRewrite {
  field: RewritableField;
  types: readonly string[] | "any";
  sources: readonly string[] | "any";
  from: (value: string) => boolean;
  to: (value: string) => boolean;
}

const isZero = (value: string) => {
  try {
    return new Decimal(value).isZero();
  } catch {
    return false;
  }
};

const isPositive = (value: string) => {
  try {
    return new Decimal(value).gt(0);
  } catch {
    return false;
  }
};

export const LEDGER_REWRITES: readonly LedgerRewrite[] = [
  {
    field: "funding",
    types: "any",
    sources: "any",
    from: (value) => value === "CASH",
    to: (value) => value === "IN_KIND",
  },
  {
    field: "taxWithheld",
    types: ["INTEREST"],
    sources: [TRADE_REPUBLIC_SOURCE],
    from: isZero,
    to: isPositive,
  },
];

export interface RewritableRow {
  source: string;
  externalId?: string | null;
  type: string;
  linkId?: string | null;
  funding?: string | null;
  taxWithheld?: string | null;
}

const DEFAULTS: Record<RewritableField, string> = {
  funding: "CASH",
  taxWithheld: "0",
};

function valueOf(row: RewritableRow, field: RewritableField): string {
  return row[field] ?? DEFAULTS[field];
}

const covers = (allowed: readonly string[] | "any", value: string) =>
  allowed === "any" || allowed.includes(value);

function ruleFor(field: string, row: RewritableRow): LedgerRewrite | undefined {
  return LEDGER_REWRITES.find(
    (rule) =>
      rule.field === field &&
      covers(rule.types, row.type) &&
      covers(rule.sources, row.source),
  );
}

export type JoinDirection = "adopt" | "keep";

export function joinDirection(
  field: string,
  stored: RewritableRow,
  incoming: RewritableRow,
): JoinDirection | null {
  if (stored.type !== incoming.type || stored.source !== incoming.source) {
    return null;
  }
  const rule = ruleFor(field, stored);
  if (!rule) return null;
  const mine = valueOf(stored, rule.field);
  const theirs = valueOf(incoming, rule.field);
  if (rule.from(mine) && rule.to(theirs)) return "adopt";
  if (rule.to(mine) && rule.from(theirs)) return "keep";
  return null;
}

export type LedgerPatch = Partial<Record<RewritableField, string>>;

export type Reconciled =
  | { kind: "join"; patch: LedgerPatch }
  | { kind: "set-aside"; fields: string[] };

export function reconcileLedgerRows(
  stored: RewritableRow,
  incoming: RewritableRow,
  fields: readonly string[],
): Reconciled {
  const patch: LedgerPatch = {};
  const unruled: string[] = [];
  const read = (row: RewritableRow, field: string) =>
    field in DEFAULTS
      ? valueOf(row, field as RewritableField)
      : ((row as unknown as Record<string, unknown>)[field] ?? null);
  for (const field of fields) {
    const mine = read(stored, field);
    const theirs = read(incoming, field);
    if (mine === theirs) continue;
    const direction = joinDirection(field, stored, incoming);
    if (direction === null) unruled.push(field);
    else if (direction === "adopt") {
      patch[field as RewritableField] = valueOf(
        incoming,
        field as RewritableField,
      );
    }
  }
  return unruled.length > 0
    ? { kind: "set-aside", fields: unruled }
    : { kind: "join", patch };
}

export function importRewrite(
  stored: RewritableRow,
  incoming: RewritableRow,
): LedgerPatch {
  const patch: LedgerPatch = {};
  for (const { field } of LEDGER_REWRITES) {
    if (joinDirection(field, stored, incoming) === "adopt") {
      patch[field] = valueOf(incoming, field);
    }
  }
  return patch;
}

const KRAKEN_INCOME_SUFFIX = ":income";

export function operationKeyOf(row: RewritableRow): string {
  if (row.linkId != null) return `${row.source}::${row.linkId}`;
  const id = row.externalId ?? "";
  const base =
    row.source === KRAKEN_SOURCE && id.endsWith(KRAKEN_INCOME_SUFFIX)
      ? id.slice(0, -KRAKEN_INCOME_SUFFIX.length)
      : id;
  return `${row.source}::${base}`;
}
