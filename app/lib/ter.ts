import Decimal from "decimal.js";

import { terPercentSchema } from "~/core/domain";
import type { Instrument } from "~/core/domain";
import type { TerLine } from "~/core/projections";

export interface TerRow {
  instrumentId: string;
  name: string;
  value: string;
  ter: string | null;
  annualCost: string | null;
  costShare: string | null;
}

export function toTerRows(
  lines: readonly TerLine[],
  instruments: readonly Instrument[],
  tag = "es-ES",
): TerRow[] {
  const byId = new Map(instruments.map((i) => [i.id, i]));

  const rows = lines
    .filter((line) => new Decimal(line.value).gt(0))
    .map((line) => {
      const ter = line.ter == null || line.ter === "" ? null : line.ter;
      return {
        instrumentId: line.instrumentId,
        name: byId.get(line.instrumentId)?.name ?? line.instrumentId,
        value: line.value,
        ter,
        annualCost:
          ter === null ? null : new Decimal(line.value).times(ter).toFixed(2),
        costShare: null as string | null,
      };
    })
    .sort((a, b) => {
      if (a.annualCost === null && b.annualCost === null) {
        return a.name.localeCompare(b.name, tag);
      }
      if (a.annualCost === null) return 1;
      if (b.annualCost === null) return -1;
      return new Decimal(b.annualCost).comparedTo(a.annualCost);
    });
  const total = rows.reduce(
    (sum, row) => (row.annualCost === null ? sum : sum.plus(row.annualCost)),
    new Decimal(0),
  );
  return total.isZero()
    ? rows
    : rows.map((row) => ({
        ...row,
        costShare:
          row.annualCost === null
            ? null
            : new Decimal(row.annualCost).div(total).toFixed(6),
      }));
}

export function terToPercentInput(ter: string | null | undefined): string {
  if (ter == null || ter === "") return "";
  return new Decimal(ter).times(100).toString().replace(".", ",");
}

export function terInputMatches(
  input: string,
  stored: string | null | undefined,
): boolean {
  const trimmed = input.trim();
  if (trimmed === "") return stored == null || stored === "";
  const parsed = terPercentSchema.safeParse(trimmed);
  if (!parsed.success || stored == null || stored === "") return false;
  try {
    return new Decimal(parsed.data).eq(stored);
  } catch {
    return false;
  }
}
