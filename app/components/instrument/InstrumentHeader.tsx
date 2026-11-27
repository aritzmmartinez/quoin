import type { ExposureKind, InstrumentType, Thesis } from "~/core/domain";
import { DASH, useCopy, useFormat } from "~/lib";

import { SignedMoney } from "../SignedMoney";
import { InstrumentMark } from "../ui/InstrumentMark";
import { ThesisChip } from "../ui/ThesisChip";
import { instrumentKindLabel } from "./instrument-label";

export interface InstrumentHeaderData {
  id: string;
  name: string;
  type: InstrumentType | null;
  exposureKind: ExposureKind | null;
  thesis: Thesis;
  quantity: string;
  price: { value: string; asOf: string } | null;
  marketValue: string | null;
  unrealizedPnL: string | null;
}

const CHIP =
  "inline-flex h-6.5 items-center rounded-full border border-border px-2.5 text-[12px] text-body";

export function InstrumentHeader({
  instrument,
}: {
  instrument: InstrumentHeaderData;
}) {
  const { formatMoney, formatPrice, formatQuantity, formatRelativeTime } =
    useFormat();
  const t = useCopy();
  const subject = {
    type: instrument.type ?? "ETF",
    exposureKind: instrument.type ? instrument.exposureKind : null,
    name: instrument.name,
  };

  return (
    <section
      aria-label={instrument.name}
      className="flex flex-wrap items-end justify-between gap-6"
    >
      <div className="flex min-w-0 items-center gap-4">
        <InstrumentMark instrument={subject} size="lg" />
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className={`${CHIP} font-mono`}>{instrument.id}</span>
          {instrument.type && (
            <span className={CHIP}>
              {instrumentKindLabel(t, { ...subject, type: instrument.type })}
            </span>
          )}
          <span className={`${CHIP} font-mono`}>
            {t.instrument.units(formatQuantity(instrument.quantity))}
          </span>
          <ThesisChip thesis={instrument.thesis} />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:items-end">
        <span className="text-[13px] text-muted">{t.instrument.value}</span>
        <span className="font-mono text-[44px] font-extralight leading-none tracking-[-0.03em]">
          {instrument.marketValue !== null
            ? formatMoney(instrument.marketValue)
            : instrument.price
              ? formatPrice(instrument.price.value)
              : DASH}
        </span>
        <span className="flex flex-wrap items-center gap-2.5 text-[13px]">
          {instrument.unrealizedPnL !== null && (
            <SignedMoney value={instrument.unrealizedPnL} />
          )}
          {instrument.price && (
            <span className="font-mono text-muted">
              {formatPrice(instrument.price.value)}
            </span>
          )}
          {instrument.price && (
            <span className="text-muted">
              {t.portfolio.updatedAt(formatRelativeTime(instrument.price.asOf))}
            </span>
          )}
        </span>
      </div>
    </section>
  );
}
