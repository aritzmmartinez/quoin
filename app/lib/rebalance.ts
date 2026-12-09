import Decimal from "decimal.js";

import {
  deriveTargetWeights,
  monthlyTotal,
  type ExposureKind,
  type Instrument,
  type InstrumentType,
  type PortfolioTarget,
} from "~/core/domain";
import {
  computeRebalance,
  type MarketValue,
  type Position,
  type RebalanceLine,
} from "~/core/projections";

import { heldValuesByInstrument } from "./portfolio";

export const DEFAULT_DRIFT_THRESHOLD = "0.02";
export const CONTRIBUTION_PARAM = "contribution";
export const DRIFT_THRESHOLD_PARAM = "drift";

const FORM_OWNED: readonly string[] = [
  CONTRIBUTION_PARAM,
  DRIFT_THRESHOLD_PARAM,
];

export function carriedParams(
  params: URLSearchParams,
  owned: readonly string[] = FORM_OWNED,
): [string, string][] {
  return [...params].filter(([key]) => !owned.includes(key));
}

export function parseDriftThreshold(params: URLSearchParams): string {
  const raw = params.get(DRIFT_THRESHOLD_PARAM);
  if (raw === null || raw.trim() === "") return DEFAULT_DRIFT_THRESHOLD;

  let parsed: Decimal;
  try {
    parsed = new Decimal(raw.replace(",", "."));
  } catch {
    return DEFAULT_DRIFT_THRESHOLD;
  }
  if (!parsed.isFinite() || parsed.lt(0) || parsed.gt(50)) {
    return DEFAULT_DRIFT_THRESHOLD;
  }
  return parsed.div(100).toString();
}

export function parseContribution(params: URLSearchParams): string | null {
  const raw = params.get(CONTRIBUTION_PARAM);
  if (raw === null || raw.trim() === "") return null;

  let parsed: Decimal;
  try {
    parsed = new Decimal(raw.replace(",", "."));
  } catch {
    return null;
  }
  if (!parsed.isFinite() || parsed.lt(0)) return null;
  return parsed.toFixed(2);
}

/** What it takes to draw an instrument's mark beside its name. */
export interface RowInstrument {
  type: InstrumentType | null;
  exposureKind: ExposureKind | null;
}

export interface RebalanceRow extends RowInstrument {
  instrumentId: string;
  name: string;
  amount: string;
  share: string;
  currentValue: string;
  targetWeight: string;
  driftBefore: string;
  driftAfter: string;
}

export interface OffPlanRow extends RowInstrument {
  instrumentId: string;
  name: string;
  value: string;
}

export interface RebalancePlan {
  contribution: string;
  rows: RebalanceRow[];
  totalDriftBefore: string;
  totalDriftAfter: string;
  isOverThreshold: boolean;
  unpriced: string[];
  offPlan: OffPlanRow[];
}

export interface RebalanceBaseLine extends RowInstrument {
  instrumentId: string;
  name: string;
  currentValue: string;
  targetWeight: string;
}

export interface RebalanceBase {
  defaultContribution: string;
  lines: RebalanceBaseLine[];
  unpriced: string[];
  offPlan: OffPlanRow[];
}

export function buildRebalancePlan(
  target: PortfolioTarget,
  positions: readonly Position[],
  marketValues: ReadonlyMap<string, MarketValue>,
  instruments: readonly Instrument[],
  contribution: string,
  driftThreshold: string = DEFAULT_DRIFT_THRESHOLD,
): RebalancePlan {
  return applyRebalance(
    buildRebalanceBase(target, positions, marketValues, instruments),
    contribution,
    driftThreshold,
  );
}

export function buildRebalanceBase(
  target: PortfolioTarget,
  positions: readonly Position[],
  marketValues: ReadonlyMap<string, MarketValue>,
  instruments: readonly Instrument[],
): RebalanceBase {
  const byId = new Map(instruments.map((i) => [i.id, i]));
  const nameOf = (id: string): string => byId.get(id)?.name ?? id;
  const kindOf = (id: string): RowInstrument => ({
    type: byId.get(id)?.type ?? null,
    exposureKind: byId.get(id)?.exposureKind ?? null,
  });

  const held = heldValuesByInstrument(positions, marketValues);

  const weights = deriveTargetWeights(target);
  const planned = new Set(weights.map((w) => w.instrumentId));

  const unpriced: string[] = [];
  const lines: RebalanceBaseLine[] = [];
  for (const weight of weights) {
    const entry = held.get(weight.instrumentId);
    if (entry?.unpriced) {
      unpriced.push(nameOf(weight.instrumentId));
      continue;
    }
    if (!new Decimal(weight.weight).gt(0)) continue;
    lines.push({
      instrumentId: weight.instrumentId,
      name: nameOf(weight.instrumentId),
      ...kindOf(weight.instrumentId),
      currentValue: (entry?.value ?? new Decimal(0)).toFixed(2),
      targetWeight: weight.weight,
    });
  }

  const offPlan: OffPlanRow[] = [];
  for (const [instrumentId, entry] of held) {
    if (planned.has(instrumentId) || !entry.value.gt(0)) continue;
    offPlan.push({
      instrumentId,
      name: nameOf(instrumentId),
      ...kindOf(instrumentId),
      value: entry.value.toFixed(2),
    });
  }
  offPlan.sort((a, b) => new Decimal(b.value).comparedTo(a.value));

  return {
    defaultContribution: monthlyTotal(target),
    lines,
    unpriced,
    offPlan,
  };
}

export function applyRebalance(
  base: RebalanceBase,
  contribution: string,
  driftThreshold: string = DEFAULT_DRIFT_THRESHOLD,
): RebalancePlan {
  const lines: RebalanceLine[] = base.lines.map((line) => ({
    instrumentId: line.instrumentId,
    currentValue: line.currentValue,
    targetWeight: line.targetWeight,
  }));
  const result = computeRebalance({ contribution, lines });
  const byInstrument = new Map(base.lines.map((l) => [l.instrumentId, l]));
  const total = new Decimal(contribution);

  const rows: RebalanceRow[] = result.allocations.map((allocation) => ({
    instrumentId: allocation.instrumentId,
    name:
      byInstrument.get(allocation.instrumentId)?.name ??
      allocation.instrumentId,
    type: byInstrument.get(allocation.instrumentId)?.type ?? null,
    exposureKind:
      byInstrument.get(allocation.instrumentId)?.exposureKind ?? null,
    amount: allocation.amount,
    share: total.isZero()
      ? "0"
      : new Decimal(allocation.amount).div(total).toFixed(6),
    currentValue:
      byInstrument.get(allocation.instrumentId)?.currentValue ?? "0",
    targetWeight:
      byInstrument.get(allocation.instrumentId)?.targetWeight ?? "0",
    driftBefore: allocation.driftBefore,
    driftAfter: allocation.driftAfter,
  }));
  rows.sort((a, b) => new Decimal(b.amount).comparedTo(a.amount));

  return {
    contribution,
    rows,
    totalDriftBefore: result.totalDriftBefore,
    totalDriftAfter: result.totalDriftAfter,
    isOverThreshold: new Decimal(result.totalDriftBefore).gt(driftThreshold),
    unpriced: base.unpriced,
    offPlan: base.offPlan,
  };
}
