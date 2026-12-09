import type { Route } from "./+types/movements-csv";

import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
} from "~/adapters/persistence";
import {
  filterMovements,
  movementsCsv,
  parseMovementFilters,
  toMovementRows,
} from "~/lib";
import { loadResidence } from "~/lib/residence.server";

export async function loader({ request }: Route.LoaderArgs) {
  const filters = parseMovementFilters(new URL(request.url).searchParams);
  const [{ calendarZone }, events, instruments] = await Promise.all([
    loadResidence(),
    new PrismaLedgerRepository().list(),
    new PrismaInstrumentRepository().list(),
  ]);
  const rows = filterMovements(
    toMovementRows(events, instruments),
    filters,
    calendarZone,
  );
  return new Response(movementsCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="quoin-movements.csv"',
      "Cache-Control": "no-store",
    },
  });
}
