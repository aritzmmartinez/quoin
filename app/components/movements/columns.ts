export type MovementColumnKey =
  | "date"
  | "type"
  | "instrument"
  | "quantity"
  | "price"
  | "costs"
  | "amount";

export interface MovementColumnDef {
  key: MovementColumnKey;
  align: "left" | "right";
}

const ALL_COLUMNS: readonly MovementColumnDef[] = [
  { key: "date", align: "left" },
  { key: "type", align: "left" },
  { key: "instrument", align: "left" },
  { key: "quantity", align: "right" },
  { key: "price", align: "right" },
  { key: "costs", align: "right" },
  { key: "amount", align: "right" },
];

export function movementColumns(showInstrument: boolean): MovementColumnDef[] {
  return ALL_COLUMNS.filter((c) => showInstrument || c.key !== "instrument");
}

export function movementsGrid(showInstrument: boolean): string {
  return showInstrument
    ? "grid-cols-[112px_152px_minmax(0,1.4fr)_112px_112px_96px_128px]"
    : "grid-cols-[112px_minmax(120px,1fr)_112px_112px_96px_128px]";
}

export function movementsMinWidth(showInstrument: boolean): string {
  return showInstrument ? "min-w-[920px]" : "min-w-[700px]";
}
