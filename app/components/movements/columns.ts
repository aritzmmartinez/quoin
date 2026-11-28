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
    ? "grid-cols-[104px_128px_minmax(152px,1.4fr)_104px_100px_88px_112px]"
    : "grid-cols-[104px_minmax(120px,1fr)_104px_100px_88px_112px]";
}

export function movementsMinWidth(showInstrument: boolean): string {
  return showInstrument ? "min-w-[932px]" : "min-w-[752px]";
}
