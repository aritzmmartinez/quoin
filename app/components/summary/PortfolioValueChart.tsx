import { useSearchParams } from "react-router";

import { parseRange, type Range, useCopy } from "~/lib";

import { CHART_AREA, SERIES } from "../charts/chart-style";
import { ChartLegend } from "../charts/ChartLegend";
import {
  InvestedVsValueChart,
  type InvestedVsValueDatum,
} from "../charts/InvestedVsValueChart";
import { usePendingRefresh } from "../charts/use-pending";
import { RangeSelector } from "../ui/RangeSelector";
import { Section } from "../ui/Section";

function UrlRangeSelector() {
  const [searchParams, setSearchParams] = useSearchParams();
  const onChange = (next: Range) => {
    const params = new URLSearchParams(searchParams);
    params.set("range", next);
    setSearchParams(params, { replace: true, preventScrollReset: true });
  };
  return <RangeSelector value={parseRange(searchParams)} onChange={onChange} />;
}

export function PortfolioValueChart({
  data,
  unpricedCount = 0,
  className = "",
}: {
  data: readonly InvestedVsValueDatum[];
  unpricedCount?: number;
  className?: string;
}) {
  const t = useCopy();
  const c = t.summary.chart;
  const busy = usePendingRefresh();
  return (
    <Section label={c.title} className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[18px] font-medium tracking-tight">{c.title}</h2>
          <ChartLegend
            items={[
              { label: c.value, mark: "line", color: SERIES.main },
              { label: c.invested, mark: "dash", color: SERIES.second },
            ]}
          />
        </div>
        <UrlRangeSelector />
      </div>
      {unpricedCount > 0 && (
        <p className="text-[12px] text-muted">{c.unpriced(unpricedCount)}</p>
      )}
      <div
        aria-busy={busy}
        className={`${CHART_AREA} transition-opacity ${busy ? "opacity-60" : ""}`}
      >
        {data.length < 2 ? (
          <p className="py-24 text-center text-[13px] text-muted">
            {c.building}
          </p>
        ) : (
          <InvestedVsValueChart
            data={data}
            height={260}
            labels={{ value: c.value, invested: c.invested }}
          />
        )}
      </div>
    </Section>
  );
}
