import type { Thesis } from "~/core/domain";

import type { InstrumentListItem } from "./instruments";
import { PAGE_PARAM, SIZE_PARAM } from "./pagination";
import { filterBySearch } from "./search";
import { onlyParamsChange } from "./view-only";

export const PENDING_KINDS = [
  "noSymbol",
  "noComposition",
  "noTer",
  "unclassified",
] as const;
export type PendingKind = (typeof PENDING_KINDS)[number];

type PendingFields = Pick<
  InstrumentListItem,
  | "quoteSymbol"
  | "exposureKind"
  | "holdingsCount"
  | "type"
  | "ter"
  | "exposure"
  | "isClosed"
>;

export function pendingOf(item: PendingFields): PendingKind[] {
  if (item.isClosed) return [];
  const pending: PendingKind[] = [];
  if (!item.quoteSymbol) pending.push("noSymbol");
  if (item.exposureKind === "EQUITY_FUND" && item.holdingsCount === 0)
    pending.push("noComposition");
  if (item.type === "ETF" && item.ter === null) pending.push("noTer");
  if (item.exposure.kind === null) pending.push("unclassified");
  return pending;
}

export function pendingCounts(
  items: readonly PendingFields[],
): Record<PendingKind, number> {
  const counts: Record<PendingKind, number> = {
    noSymbol: 0,
    noComposition: 0,
    noTer: 0,
    unclassified: 0,
  };
  for (const item of items) for (const kind of pendingOf(item)) counts[kind]++;
  return counts;
}

export const INSTRUMENT_FILTERS = [
  "all",
  "pending",
  "held",
  "closed",
  "noThesis",
  ...PENDING_KINDS,
] as const;
export type InstrumentFilter = (typeof INSTRUMENT_FILTERS)[number];

export const FILTER_PARAM = "filter";
export const QUERY_PARAM = "q";

export function parseInstrumentFilter(
  params: URLSearchParams,
): InstrumentFilter {
  const raw = params.get(FILTER_PARAM);
  return (INSTRUMENT_FILTERS as readonly (string | null)[]).includes(raw)
    ? (raw as InstrumentFilter)
    : "all";
}

export function filterInstruments<
  T extends PendingFields & {
    id: string;
    name: string;
    quoteSymbol: string | null;
    thesis: Thesis | null;
  },
>(items: readonly T[], filter: InstrumentFilter, query: string): T[] {
  const kept = items.filter((item) => {
    switch (filter) {
      case "all":
        return true;
      case "pending":
        return pendingOf(item).length > 0;
      case "held":
        return !item.isClosed;
      case "closed":
        return item.isClosed;
      case "noThesis":
        return item.thesis === null;
      default:
        return pendingOf(item).includes(filter);
    }
  });
  return filterBySearch(kept, query, (item) => [
    item.name,
    item.id,
    item.quoteSymbol,
  ]);
}

const VIEW_ONLY: readonly string[] = [
  FILTER_PARAM,
  QUERY_PARAM,
  PAGE_PARAM,
  SIZE_PARAM,
];

export function viewOnlyChange(
  args: Parameters<typeof onlyParamsChange>[0],
): boolean {
  return onlyParamsChange(args, VIEW_ONLY);
}
