import Decimal from "decimal.js";

import type { ExposureKind, InstrumentType, Thesis } from "~/core/domain";
import { DASH, useCopy, useFormat } from "~/lib";

import { SignedMoney } from "../SignedMoney";
import { InstrumentMark } from "../ui/InstrumentMark";
import { ThesisChip } from "../ui/ThesisChip";
import { signClass, signedPercent } from "../ui/signed";
import { instrumentKindLabel } from "./instrument-label";

export interface InstrumentHeaderData {
  id: string;
  name: string;
  type: InstrumentType | null;
  exposureKind: ExposureKind | null;
  thesis: Thesis | null;
  quantity: string;
  price: { value: string; asOf: string } | null;
  marketValue: string | null;
  unrealizedPnL: string | null;
}

function returnOnCost(value: string | null, pnl: string | null): string | null {
  if (value === null || pnl === null) return null;
  const cost = new Decimal(value).minus(pnl);
  return cost.lte(0) ? null : new Decimal(pnl).div(cost).toFixed(6);
}

const CHIP =
  "inline-flex h-6.5 items-center rounded-full border border-border px-2.5 text-[12px] text-body";

export function InstrumentHeader({
  instrument,
}: {
  instrument: InstrumentHeaderData;
}) {
  const {
    formatMoney,
    formatPercent,
    formatPrice,
    formatQuantity,
    formatRelativeTime,
  } = useFormat();
  const pnlPct = returnOnCost(instrument.marketValue, instrument.unrealizedPnL);
  const t = useCopy();
  const subject = {
    type: instrument.type ?? "ETF",
    exposureKind: instrument.type ? instrument.exposureKind : null,
    name: instrument.name,
  };

  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex min-w-0 items-center gap-4">
        <InstrumentMark instrument={subject} size="lg" />
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-[28px] font-normal leading-tight tracking-tight">
            {instrument.name}
          </h1>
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
        {instrument.unrealizedPnL !== null && (
          <span className="flex flex-wrap items-center gap-2.5 text-[14px]">
            <span className="font-mono">
              <SignedMoney value={instrument.unrealizedPnL} />
            </span>
            {pnlPct !== null && (
              <span className={`font-mono ${signClass(pnlPct)}`}>
                {signedPercent(formatPercent, pnlPct)}
              </span>
            )}
          </span>
        )}
        <span className="flex flex-wrap items-center gap-2.5 text-[12px]">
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
    </div>
  );
}

export function InstrumentPageHeader({ data }: { data: unknown }) {
  const instrument = (data as { instrument?: InstrumentHeaderData } | undefined)
    ?.instrument;
  return instrument ? <InstrumentHeader instrument={instrument} /> : null;
}
