import "dotenv/config";

import Decimal from "decimal.js";

import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
  prisma,
} from "~/adapters/persistence";
import { dayOf, toIsoDate, today } from "~/core/calendar";
import {
  computeTaxHistory,
  costUpdateFor,
  taxYearOf,
  territoryRules,
  type Jurisdiction,
  type RealizedGainDetail,
} from "~/core/tax";
import { loadResidence } from "~/lib/residence.server";
import {
  buildTaxYearView,
  taxExclusions,
  taxOptionsFor,
  unclassifiedSales,
  windowOpenUntil,
} from "~/lib/tax";
import { announceDatabase } from "./lib/db-target";

const YEAR = Number(
  process.argv.find((a) => /^\d{4}$/.test(a)) ??
    process.argv.find((a) => a.startsWith("--year="))?.slice("--year=".length),
);

if (!Number.isInteger(YEAR)) {
  console.error("Usage: pnpm tax:explain <year>   e.g. pnpm tax:explain 2025");
  process.exit(1);
}

function eur(value: string): string {
  return new Decimal(value).toFixed(2).padStart(12);
}

let JURISDICTION: Jurisdiction;
let TODAY = "";

function day(t: Date): string {
  return dayOf(t, JURISDICTION.zone);
}

function printSale(gain: RealizedGainDetail, names: Map<string, string>): void {
  const name = names.get(gain.instrumentId) ?? gain.instrumentId;
  const flag = gain.washSale
    ? "  <-- REPURCHASE"
    : gain.unlistedNotice
      ? "  <-- NOTE (no repurchase rule)"
      : "";
  console.log(
    `  ${day(gain.ts)}  ${gain.instrumentId.padEnd(14)} qty ${gain.quantity.padStart(12)}` +
      `  gross ${eur(gain.grossAmount)}  fees ${eur(gain.fees)}  cost ${eur(gain.costBasis)}` +
      `  pnl ${eur(gain.realizedPnL)}  ${name}${flag}`,
  );
  if (gain.costUpdate?.source) {
    console.log(
      `      cost before coefficients ${eur(gain.historicalCostBasis)}  updated ${eur(gain.costBasis)}`,
    );
  }

  const openUntil = windowOpenUntil(gain, TODAY);
  if (openUntil) {
    console.log(
      `      window open until ${openUntil}: a purchase before then can still defer this loss`,
    );
  }

  const ws = gain.washSale;
  if (ws) {
    console.log(
      `      window: [${toIsoDate(ws.window.start)} .. ${toIsoDate(ws.window.end)}]  (${ws.source}, sale ± ${ws.windowMonths}m, ${JURISDICTION.zone})`,
    );
    console.log(
      `      before ${ws.before}  R ${ws.remainingAfter}  repurchase_before ${ws.repurchaseBefore}` +
        `  repurchase_after ${ws.repurchaseAfter}  repurchased ${ws.repurchased} of ${gain.quantity}`,
    );
    console.log(
      `      non-computable fraction ${new Decimal(ws.fraction).toFixed(6)}` +
        `  own non-computable ${eur(gain.nonComputable)}  computable ${eur(gain.computablePnL)}` +
        (gain.carriedOver !== "0"
          ? `  inherited deferral moved on ${eur(gain.carriedOver)}`
          : ""),
    );
    for (const r of ws.recipients) {
      console.log(
        `      -> recipient ${r.buyEventId.padEnd(14)} acquired ${day(r.acquiredAt)}` +
          `  qty ${r.quantity.padStart(12)}  deferred ${eur(r.deferredLoss)}`,
      );
    }
  }
  if (gain.unlistedNotice) {
    console.log(
      `      no repurchase rule covers this sale; acquired again ${day(gain.unlistedNotice.buyTs)}` +
        ` (${gain.unlistedNotice.buyEventId}) — informative only, nothing changes`,
    );
  }
  for (const lot of gain.lots) {
    console.log(
      `      lot ${lot.buyEventId.padEnd(14)} acquired ${day(lot.acquiredAt)}` +
        `  qty ${lot.quantity.padStart(12)}  unit cost ${new Decimal(lot.unitCost).toFixed(4).padStart(10)}` +
        (lot.coefficient === null ? "" : `  coefficient ${lot.coefficient}`),
    );
  }
}

async function main(): Promise<void> {
  announceDatabase();

  JURISDICTION = (await loadResidence()).jurisdiction;
  TODAY = today(JURISDICTION.zone, new Date());

  const [events, instruments] = await Promise.all([
    new PrismaLedgerRepository().list(),
    new PrismaInstrumentRepository().list(),
  ]);
  const names = new Map(instruments.map((i) => [i.id, i.name]));

  const excluded = taxExclusions(events, instruments);
  if (excluded.length > 0) {
    console.log(
      `! No exchange rate: ${excluded.join(", ")}.\n` +
        "  Their trades could not be converted to euros and are not part of\n" +
        "  this calculation. Check them before using these figures in a tax\n" +
        "  return.\n",
    );
  }

  const unclassified = unclassifiedSales(events, instruments);
  if (unclassified.length > 0) {
    console.log(
      `! No repurchase rule: ${unclassified.join(", ")}.\n` +
        "  A bond, commodity or cash instrument is neither a listed security\n" +
        "  nor a crypto asset, so its sales are computed with no repurchase\n" +
        "  rule. Check them before using these figures in a tax return.\n",
    );
  }

  const history = computeTaxHistory(
    events,
    taxOptionsFor(instruments, JURISDICTION),
  );
  const saleDays = new Map(history.gains.map((g) => [g.eventId, day(g.ts)]));
  const result = taxYearOf(history, YEAR);

  console.log(`Fiscal year ${result.year} — territory: ${result.territory}\n`);

  const costUpdate = costUpdateFor(result.territory, YEAR);
  if (costUpdate) {
    console.log(
      costUpdate.source
        ? `Updating coefficients: ${costUpdate.source}\n`
        : `! No table of updating coefficients for sales in ${YEAR}: costs are not updated. Update Quoin.\n`,
    );
  }

  if (result.gains.length === 0) {
    console.log("No sales fell in this fiscal year.");
  } else {
    console.log(`Sales (${result.gains.length}), FIFO:\n`);
    for (const gain of result.gains) printSale(gain, names);
  }

  if (result.integrations.length > 0) {
    console.log(`\nDeferred losses that compute in ${YEAR}:\n`);
    for (const i of result.integrations) {
      console.log(
        `  ${day(i.ts)}  ${i.instrumentId.padEnd(14)} sale ${i.integratedByEventId.padEnd(14)}` +
          `  from loss of ${day(i.originTs)} (${i.originEventId})  ${eur(i.amount)}`,
      );
    }
  }

  const sum = (values: string[]): string =>
    values.reduce((acc, v) => acc.plus(v), new Decimal(0)).toFixed();
  const ownNet = sum(result.gains.map((g) => g.realizedPnL));
  const nonComputable = sum(result.gains.map((g) => g.nonComputable));
  const integrated = sum(result.integrations.map((i) => i.amount));
  const affected = result.gains.filter((g) => g.washSale).length;
  const repurchase = territoryRules(result.territory).citations.repurchase;

  console.log(
    `\nOwn-year result of the sales:            ${eur(ownNet)}` +
      `  (${result.gains.length} sales, ${affected} with a repurchase, ${repurchase})`,
  );
  console.log(`Non-computable, deferred:                ${eur(nonComputable)}`);
  console.log(`Deferred losses computing this year:     ${eur(integrated)}`);
  console.log(
    `Computable net for the year:             ${eur(result.computableNet)}\n`,
  );

  if (result.pending.length > 0) {
    console.log(`Deferred losses still pending at 31-12-${YEAR}:\n`);
    for (const p of result.pending) {
      for (const piece of p.pieces) {
        console.log(
          `  units ${p.buyEventId.padEnd(14)} acquired ${day(p.acquiredAt)}  ${p.instrumentId.padEnd(14)}` +
            `  from loss of ${saleDays.get(piece.originEventId) ?? "?"} (${piece.originEventId})  ${eur(piece.amount)}`,
        );
      }
    }
    console.log("");
  }

  const view = buildTaxYearView(events, instruments, YEAR, JURISDICTION, TODAY);
  console.log(
    `Capital gains carryforward, ${view.carryforward[0]!.year}..${YEAR}` +
      ` (${territoryRules(result.territory).citations.gainsCarryforward}):\n`,
  );
  console.log(
    "year   ownNet          crossOffset     consumedFromCarry   absorbedFromOther   crossedToOther   finalNet        pendingLossRemaining",
  );
  for (const step of view.carryforward) {
    console.log(
      `${step.year}  ${eur(step.ownNet)}   ${eur(step.crossOffset)}   ${eur(step.consumedFromCarryforward)}` +
        `        ${eur(step.absorbedFromOther)}        ${eur(step.crossedToOther)}     ${eur(step.finalNet)}   ${eur(step.pendingLossRemaining)}`,
    );
  }

  console.log(`\nCapital gains balance:          ${eur(view.netSavingsBase)}`);
  console.log(
    `Income from movable capital:    ${eur(view.savingsIncome.finalNet)}`,
  );
  console.log(`Savings base for ${YEAR}:          ${eur(view.savingsBase)}`);

  if (!view.scale || view.quota === null) {
    console.log(
      `\nNo tax scale on file for ${result.territory} ${YEAR} — cannot compute quota.`,
    );
    return;
  }

  console.log(`Scale in force: ${view.scale.source}`);
  console.log(`Quota: ${eur(view.quota)} EUR`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
