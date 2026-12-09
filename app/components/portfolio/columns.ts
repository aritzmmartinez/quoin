import type { SortKey } from "~/lib";

export const GRID_TEMPLATE =
  "grid-cols-[minmax(200px,1.8fr)_96px_104px_104px_112px_112px_72px]";
export const TABLE_MIN_WIDTH = "min-w-[952px]";

export interface ColumnDef {
  key: SortKey;
  align: "left" | "right";
}

export const COLUMNS: ColumnDef[] = [
  { key: "name", align: "left" },
  { key: "quantity", align: "right" },
  { key: "price", align: "right" },
  { key: "averageCost", align: "right" },
  { key: "marketValue", align: "right" },
  { key: "unrealizedPnL", align: "right" },
  { key: "returnPct", align: "right" },
];
