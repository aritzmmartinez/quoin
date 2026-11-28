import type { SortKey } from "~/lib";

/**
 * Single grid template shared by the header and every row so columns stay
 * pixel-aligned:
 * Instrumento (with its type beneath) | Cantidad | Precio medio | Coste | Valor | P&L | Peso.
 *
 * The table scrolls horizontally, so this wide layout stays usable on narrow
 * viewports. P&L here is *unrealized* (value − invested); realized P&L lives in
 * the expandable detail.
 */
export const GRID_TEMPLATE =
  "grid-cols-[minmax(200px,1.8fr)_96px_104px_112px_112px_112px_72px]";
export const TABLE_MIN_WIDTH = "min-w-[952px]";

export interface ColumnDef {
  key: SortKey;
  align: "left" | "right";
}

export const COLUMNS: ColumnDef[] = [
  { key: "name", align: "left" },
  { key: "quantity", align: "right" },
  { key: "averageCost", align: "right" },
  { key: "costBasis", align: "right" },
  { key: "marketValue", align: "right" },
  { key: "unrealizedPnL", align: "right" },
  { key: "weight", align: "right" },
];
