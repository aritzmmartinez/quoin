import { useState } from "react";

import { useCopy } from "~/lib";

import { SegmentedButtons } from "../ui/Segmented";
import { InstrumentPriceChart } from "./InstrumentPriceChart";
import {
  type InvestedVsValueDatum,
  InstrumentValueChart,
} from "./InstrumentValueChart";
import type { PriceChartPoint } from "./price-chart-data";

type View = "price" | "position";

export function InstrumentChart({
  price,
  position,
  unrated,
  className = "",
}: {
  price: PriceChartPoint[];
  position: InvestedVsValueDatum[];
  unrated: boolean;
  className?: string;
}) {
  const copy = useCopy().instrument.chartView;
  const [view, setView] = useState<View>("price");
  const switcher = (
    <SegmentedButtons<View>
      label={copy.label}
      value={view}
      onSelect={setView}
      segments={[
        { key: "price", label: copy.price },
        { key: "position", label: copy.position },
      ]}
    />
  );

  return view === "price" ? (
    <InstrumentPriceChart
      data={price}
      unrated={unrated}
      className={className}
      switcher={switcher}
    />
  ) : (
    <InstrumentValueChart
      data={position}
      className={className}
      switcher={switcher}
    />
  );
}
