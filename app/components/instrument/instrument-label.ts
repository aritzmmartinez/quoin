import {
  effectiveExposure,
  type Instrument,
  type InstrumentType,
} from "~/core/domain";
import type { Copy } from "~/lib";

const FUNDS: readonly InstrumentType[] = ["ETF", "BOND", "COMMODITY"];

export function instrumentKindLabel(
  t: Copy,
  instrument: Pick<Instrument, "type" | "exposureKind">,
): string {
  const type = t.labels.instrumentType[instrument.type];
  if (!FUNDS.includes(instrument.type)) return type;
  const { kind } = effectiveExposure(instrument);
  return `${type} · ${kind ? t.labels.exposureKind[kind] : t.labels.exposureKindFallback}`;
}
