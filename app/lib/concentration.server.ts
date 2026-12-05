import {
  PrismaHoldingsRepository,
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
  PrismaSecurityIdentityRepository,
} from "~/adapters/persistence";
import { BASE_CURRENCY } from "~/core/domain";
import {
  computeExposures,
  computeMarketValues,
  computePositions,
  summarizeExposures,
} from "~/core/projections";

import {
  lookThrough,
  THRESHOLD_MIN_PERCENT,
  toExposureRows,
} from "./exposures";
import { loadValuation } from "./rate-book.server";
import { loadResidence } from "./residence.server";

export interface ConcentrationLeaf {
  key: string;
  name: string;
  weight: string;
}

export async function loadConcentrationLeaves(): Promise<ConcentrationLeaf[]> {
  const { jurisdiction, calendarZone } = await loadResidence();
  const [instruments, events, valuation, holdings, identities] =
    await Promise.all([
      new PrismaInstrumentRepository().list(),
      new PrismaLedgerRepository().list(),
      loadValuation(calendarZone),
      new PrismaHoldingsRepository().all(),
      new PrismaSecurityIdentityRepository().all(),
    ]);
  const positions = computePositions(events, jurisdiction);
  const exposures = computeExposures(
    positions,
    computeMarketValues(positions, valuation.prices, BASE_CURRENCY),
    lookThrough(instruments, holdings, identities.values()),
    new Map(instruments.map((i) => [i.id, i.name])),
  );
  const minimum = THRESHOLD_MIN_PERCENT / 100;
  return toExposureRows(exposures, summarizeExposures(exposures).total).flatMap(
    (row) =>
      row.weight !== null && Number(row.weight) >= minimum
        ? [{ key: row.key, name: row.name, weight: row.weight }]
        : [],
  );
}
