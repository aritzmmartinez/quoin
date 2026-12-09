import Decimal from "decimal.js";

import {
  deriveTargetWeights,
  type ExposureKind,
  monthlyTotal,
  type Instrument,
  type InstrumentType,
  type PortfolioTarget,
} from "~/core/domain";

import type { RebalanceBase } from "./rebalance";

export interface TargetRow {
  instrumentId: string;
  name: string;
  type: InstrumentType | null;
  exposureKind: ExposureKind | null;
  monthlyAmount: string;
  weight: string;
  held: boolean;
  known: boolean;
}

export function toTargetRows(
  target: PortfolioTarget,
  instruments: ReadonlyMap<string, Instrument>,
  heldIds: ReadonlySet<string> = new Set(),
): TargetRow[] {
  return deriveTargetWeights(target).map((allocation) => {
    const instrument = instruments.get(allocation.instrumentId);
    return {
      instrumentId: allocation.instrumentId,
      name: instrument?.name ?? allocation.instrumentId,
      type: instrument?.type ?? null,
      exposureKind: instrument?.exposureKind ?? null,
      monthlyAmount: allocation.monthlyAmount,
      weight: allocation.weight,
      held: heldIds.has(allocation.instrumentId),
      known: instrument !== undefined,
    };
  });
}

export interface TargetVersionRow {
  id: string;
  lines: string;
  name: string;
  activeFrom: string;
  note: string | null;
  monthlyTotal: string;
  lineCount: number;
  isActive: boolean;
}

export function toTargetVersionRows(
  targets: readonly PortfolioTarget[],
  activeId: string | null,
): TargetVersionRow[] {
  return targets
    .map((target) => ({
      id: target.id,
      lines: targetLinesText(target),
      name: target.name,
      activeFrom: target.activeFrom,
      note: target.note ?? null,
      monthlyTotal: monthlyTotal(target),
      lineCount: target.lines.length,
      isActive: target.id === activeId,
    }))
    .sort((a, b) => b.activeFrom.localeCompare(a.activeFrom));
}

export function targetLinesText(target: PortfolioTarget): string {
  return target.lines
    .map((line) => `${line.instrumentId} ${line.monthlyAmount}`)
    .join("\n");
}

export interface RealWeights {
  byId: Record<string, string>;
  offPlanShare: string | null;
  offPlanCount: number;
}

export function realWeights(base: RebalanceBase): RealWeights {
  const inPlan = base.lines.reduce(
    (sum, line) => sum.plus(line.currentValue),
    new Decimal(0),
  );
  const offPlan = base.offPlan.reduce(
    (sum, row) => sum.plus(row.value),
    new Decimal(0),
  );
  const total = inPlan.plus(offPlan);
  return {
    byId: inPlan.isZero()
      ? {}
      : Object.fromEntries(
          base.lines.map((line) => [
            line.instrumentId,
            new Decimal(line.currentValue).div(inPlan).toFixed(6),
          ]),
        ),
    offPlanShare: total.isZero() ? null : offPlan.div(total).toFixed(6),
    offPlanCount: base.offPlan.length,
  };
}
