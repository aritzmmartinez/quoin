import { z } from "zod";

import { readCsv, requireColumns, rowRef, type CsvRecord } from "../csv";
import type { RowError } from "../discard";

export const tradeRepublicRowSchema = z.object({
  datetime: z.iso.datetime({ offset: true }),
  category: z.string(),
  type: z.string(),
  asset_class: z.string(),
  name: z.string(),
  symbol: z.string(),
  shares: z.string(),
  price: z.string(),
  amount: z.string(),
  fee: z.string(),
  tax: z.string(),
  currency: z.string(),
  transaction_id: z.string(),
  original_amount: z.string().optional(),
  original_currency: z.string().optional(),
  fx_rate: z.string().optional(),
});

export type TradeRepublicRow = z.infer<typeof tradeRepublicRowSchema>;

export type TradeRepublicParsedRow = TradeRepublicRow & { position: number };

const COLUMNS = Object.entries(tradeRepublicRowSchema.shape)
  .filter(([, schema]) => !schema.safeParse(undefined).success)
  .map(([column]) => column);

const instantSchema = tradeRepublicRowSchema.shape.datetime;

export function instantOf(datetime: string | undefined): Date | null {
  const parsed = instantSchema.safeParse(datetime);
  return parsed.success ? new Date(parsed.data) : null;
}

export function tradeRepublicRowRef(row: {
  transaction_id?: string;
  position: number;
  datetime?: string;
  type?: string;
}) {
  return rowRef(
    row.transaction_id,
    row.position,
    row.datetime,
    row.type,
    instantOf(row.datetime),
  );
}

export function parseTradeRepublicCsv(csv: string): {
  rows: TradeRepublicParsedRow[];
  errors: RowError[];
} {
  const read = readCsv(csv, COLUMNS);
  requireColumns(read);
  const ref = ({ raw, position }: CsvRecord) =>
    tradeRepublicRowRef({ ...raw, position });

  const errors: RowError[] = [];
  const parsed: TradeRepublicParsedRow[] = [];
  for (const record of read.records) {
    if (record.malformed) {
      errors.push({ ...ref(record), reason: "wrong-field-count" });
      continue;
    }
    const row = tradeRepublicRowSchema.safeParse(record.raw);
    if (row.success) parsed.push({ ...row.data, position: record.position });
    else errors.push({ ...ref(record), reason: "invalid-date" });
  }
  return withoutRepeatedIds(parsed, errors);
}

const sameRow = (a: TradeRepublicParsedRow, b: TradeRepublicParsedRow) =>
  JSON.stringify({ ...a, position: 0 }) ===
  JSON.stringify({ ...b, position: 0 });

function withoutRepeatedIds(
  parsed: readonly TradeRepublicParsedRow[],
  errors: RowError[],
): { rows: TradeRepublicParsedRow[]; errors: RowError[] } {
  const byId = new Map<string, TradeRepublicParsedRow[]>();
  for (const row of parsed) {
    if (row.transaction_id.trim() === "") continue;
    const list = byId.get(row.transaction_id) ?? [];
    list.push(row);
    byId.set(row.transaction_id, list);
  }
  const rows: TradeRepublicParsedRow[] = [];
  for (const row of parsed) {
    const repeats = byId.get(row.transaction_id);
    if (!repeats || repeats.length === 1) {
      rows.push(row);
      continue;
    }
    const [first, ...others] = repeats;
    if (row !== first) continue;
    if (others.every((other) => sameRow(row, other))) {
      rows.push(row);
      continue;
    }
    const named = (repeated: TradeRepublicParsedRow): RowError => ({
      ...tradeRepublicRowRef(repeated),
      reason: "duplicate-id",
    });
    errors.push({ ...named(row), rows: others.map(named) });
  }
  return { rows, errors };
}
