import type { Broker, ImportSummary } from "~/adapters/ingestion";
import type { PriceFillResult } from "~/lib/ingest";

import { useCopy } from "~/lib";
import { RateConflicts } from "../RateConflicts";
import { SummaryList } from "./SummaryList";

export function DoneStep({
  broker,
  summary,
  fill,
  unmapped,
  recovered,
  needsMapping,
}: {
  broker: Broker;
  summary: ImportSummary;
  fill: PriceFillResult | null;
  unmapped: number;
  recovered: number;
  needsMapping: boolean;
}) {
  const t = useCopy();
  const copy = t.ingest.done;
  const discarded = Object.values(summary.discarded).reduce(
    (sum, count) => sum + count,
    0,
  );

  return (
    <>
      <p className="mb-3 text-[13px] font-medium">{copy.title}</p>

      <SummaryList broker={broker} summary={summary} />

      <ul className="mt-3 space-y-1 text-[12px] text-muted">
        <li>{copy.imported(summary.imported)}</li>
        {recovered > 0 && <li>{copy.recovered(recovered)}</li>}
        {needsMapping && (
          <li className="text-negative">{copy.rewardsNeedMapping}</li>
        )}
        {summary.corrected > 0 && <li>{copy.corrected(summary.corrected)}</li>}
        {summary.duplicates > 0 && (
          <li>{copy.duplicates(summary.duplicates)}</li>
        )}
        {discarded > 0 && <li>{copy.discarded(discarded)}</li>}
        {fill && <li>{copy.candles(fill.candles)}</li>}
        {fill && <li>{copy.synced(fill.synced)}</li>}
        {fill && fill.noRateSeries > 0 && (
          <li className="text-negative">
            {t.fx.noRateSeriesCount(fill.noRateSeries)}
          </li>
        )}
        {fill && fill.stale > 0 && (
          <li className="text-negative">{copy.staleWarning(fill.stale)}</li>
        )}
        {fill && fill.ratesUnavailable.length > 0 && (
          <li className="text-negative">
            {t.fx.ratesUnavailableFor(fill.ratesUnavailable.join(", "))}
          </li>
        )}
        {fill && fill.unavailable.length > 0 && (
          <li className="text-negative">
            {copy.unavailable(fill.unavailable.join(", "))}
          </li>
        )}
        {unmapped > 0 && <li>{copy.unmapped(unmapped)}</li>}
        {unmapped > 0 && <li>{t.ingest.closeConfirm.hint}</li>}
      </ul>
      {fill && <RateConflicts conflicts={fill.rateConflicts} />}
    </>
  );
}
