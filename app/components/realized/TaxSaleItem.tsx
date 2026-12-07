import { type ReactNode, useState } from "react";

import type { Territory } from "~/core/tax";
import {
  DASH,
  type TaxSaleRow,
  type TaxWashSaleRow,
  useCopy,
  useFormat,
} from "~/lib";

import { SignedMoney } from "../SignedMoney";
import { ThesisChip } from "../ui/ThesisChip";
import {
  TABLE_CELLS,
  TABLE_DIVIDER,
  TABLE_HOVER,
  TABLE_MONO,
  TABLE_NUM,
} from "../ui/table";
import { DeferredAmount } from "./DeferredAmount";
import {
  TAX_BREAKDOWN_GRID,
  TAX_LOT_COEFFICIENT_GRID,
  TAX_LOT_GRID,
  TAX_RECIPIENT_GRID,
  TAX_SALE_GRID,
} from "./tax-columns";

const BADGE = "shrink-0 rounded-full border px-2 py-0.5 text-[11px]";

export function TaxSaleItem({
  sale,
  territory,
}: {
  sale: TaxSaleRow;
  territory: Territory;
}) {
  const {
    formatMoney,
    formatQuantity,
    formatCalendarDate,
    formatInstant,
    formatPercent,
    formatPrice,
    formatSignedMoney,
  } = useFormat();
  const t = useCopy();
  const [open, setOpen] = useState(false);
  const copy = t.realized.fiscal;
  const washSale = sale.washSale;
  const material = washSale !== null && !sale.deferralMinor;
  const updates = sale.costUpdate !== null;
  const lotGrid = updates ? TAX_LOT_COEFFICIENT_GRID : TAX_LOT_GRID;

  return (
    <li className={TABLE_DIVIDER}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? copy.collapse : copy.expand}
        className={`${TABLE_CELLS} ${TABLE_HOVER} ${TAX_SALE_GRID} w-full text-left ${
          material ? "bg-negative/4" : ""
        }`}
      >
        <span className={`${TABLE_MONO} text-muted`}>
          {formatInstant(sale.t)}
        </span>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-text">{sale.name}</span>
            <ThesisChip thesis={sale.thesis} />
            {material && (
              <span
                className={`${BADGE} border-negative/40 bg-negative/10 text-negative`}
              >
                {copy.washSaleBadge}
              </span>
            )}
            {sale.unlistedRepurchaseAt && (
              <span className={`${BADGE} border-border text-muted`}>
                {copy.unlistedBadge}
              </span>
            )}
          </div>
          {washSale && !material && (
            <div className="mt-0.5 text-[12px] leading-snug text-muted">
              {copy.minorDeferralReason(
                formatPercent(washSale.fraction, 1, { floorNonZero: true }),
                formatMoney("0.01"),
              )}
            </div>
          )}
          {washSale && material && (
            <div className="mt-0.5 text-[12px] leading-snug text-negative">
              {copy.washSaleReason(
                washSale.source,
                formatQuantity(washSale.repurchased),
                formatQuantity(sale.quantity),
              )}
              {sale.nonComputable !== "0" &&
                ` ${copy.ownDeferredReason(
                  formatPercent(washSale.fraction, 1, { floorNonZero: true }),
                  formatSignedMoney(sale.nonComputable).text,
                )}`}
              {sale.carriedOver !== "0" &&
                ` ${copy.carriedOverReason(formatSignedMoney(sale.carriedOver).text)}`}
            </div>
          )}
          {sale.windowOpenUntil && (
            <div className="mt-0.5 text-[12px] leading-snug text-muted">
              {copy.windowOpenReason(formatCalendarDate(sale.windowOpenUntil))}
            </div>
          )}
          {sale.unlistedRepurchaseAt && (
            <div className="mt-0.5 text-[12px] leading-snug text-muted">
              {copy.unlistedReason[territory](
                formatInstant(sale.unlistedRepurchaseAt),
              )}
            </div>
          )}
        </div>

        <span className={`${TABLE_NUM}`}>{formatQuantity(sale.quantity)}</span>
        <span className={`${TABLE_NUM}`}>{formatMoney(sale.grossAmount)}</span>
        <span className={`${TABLE_NUM} font-normal text-muted`}>
          {Number(sale.fees) === 0 ? DASH : formatMoney(sale.fees)}
        </span>
        <span className={`${TABLE_NUM}`}>{formatMoney(sale.costBasis)}</span>
        <span className={`${TABLE_NUM}`}>
          <SignedMoney value={sale.realizedPnL} />
        </span>
        <span aria-hidden="true" className="justify-self-end text-muted">
          {open ? "−" : "+"}
        </span>
      </button>

      {open && (
        <div className="mb-3 rounded-[18px] bg-surface-2 px-gutter py-4">
          {washSale && <WashSaleBreakdown sale={sale} washSale={washSale} />}

          {updates && (
            <div className="mb-4">
              {(
                [
                  [copy.historicalCost, sale.historicalCostBasis],
                  [copy.updatedCost, sale.costBasis],
                ] as const
              ).map(([label, value]) => (
                <div
                  key={label}
                  className={`grid ${TAX_BREAKDOWN_GRID} gap-2 py-0.5 text-[12px]`}
                >
                  <span className="text-muted">{label}</span>
                  <span className={`${TABLE_NUM}`}>{formatMoney(value)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="mb-2 text-[12px] text-muted">{copy.lotsTitle}</div>
          <div className={`grid ${lotGrid} gap-2 pb-1 text-[12px] text-muted`}>
            <span>{copy.lotsColumns.acquiredAt}</span>
            <span className={`${TABLE_NUM}`}>{copy.lotsColumns.quantity}</span>
            <span className={`${TABLE_NUM}`}>{copy.lotsColumns.unitCost}</span>
            {updates && (
              <span className={`${TABLE_NUM}`}>
                {copy.lotsColumns.coefficient}
              </span>
            )}
          </div>
          {sale.lots.map((lot) => (
            <div
              key={lot.buyEventId}
              className={`grid ${lotGrid} gap-2 py-1 font-mono text-[12px]`}
            >
              <span>{formatInstant(lot.acquiredAt)}</span>
              <span className={`${TABLE_NUM}`}>
                {formatQuantity(lot.quantity)}
              </span>
              <span className={`${TABLE_NUM}`}>
                {formatPrice(lot.unitCost)}
              </span>
              {updates && (
                <span className={`${TABLE_NUM}`}>
                  {lot.coefficient ?? copy.noCoefficient}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </li>
  );
}

function WashSaleBreakdown({
  sale,
  washSale,
}: {
  sale: TaxSaleRow;
  washSale: TaxWashSaleRow;
}) {
  const months = washSale.windowMonths;
  const { formatQuantity, formatInstant, formatPercent } = useFormat();
  const copy = useCopy().realized.fiscal.breakdown;

  const rows: [string, ReactNode][] = [
    [copy.before(months), formatQuantity(washSale.before)],
    [copy.remainingAfter, formatQuantity(washSale.remainingAfter)],
    [copy.repurchaseBefore, formatQuantity(washSale.repurchaseBefore)],
    [copy.repurchaseAfter(months), formatQuantity(washSale.repurchaseAfter)],
    [copy.repurchased, formatQuantity(washSale.repurchased)],
    [copy.share, formatPercent(washSale.fraction, 2, { floorNonZero: true })],
  ];
  if (sale.nonComputable !== "0") {
    rows.push([
      copy.nonComputable,
      <DeferredAmount value={sale.nonComputable} />,
    ]);
  }
  if (sale.carriedOver !== "0") {
    rows.push([copy.carriedOver, <DeferredAmount value={sale.carriedOver} />]);
  }

  return (
    <div className="mb-4">
      <div className="mb-2 text-[12px] text-muted">
        {copy.title[washSale.assetClass]}
      </div>
      {rows.map(([label, value]) => (
        <div
          key={label}
          className={`grid ${TAX_BREAKDOWN_GRID} gap-2 py-0.5 text-[12px]`}
        >
          <span className="text-muted">{label}</span>
          <span className={`${TABLE_NUM}`}>{value}</span>
        </div>
      ))}

      <div className="mt-3 mb-2 text-[12px] text-muted">
        {copy.recipientsTitle}
      </div>
      <div
        className={`grid ${TAX_RECIPIENT_GRID} gap-2 pb-1 text-[12px] text-muted`}
      >
        <span>{copy.recipientsColumns.acquiredAt}</span>
        <span className={`${TABLE_NUM}`}>
          {copy.recipientsColumns.quantity}
        </span>
        <span className={`${TABLE_NUM}`}>
          {copy.recipientsColumns.deferredLoss}
        </span>
      </div>
      {washSale.recipients.map((r) => (
        <div
          key={r.buyEventId}
          className={`grid ${TAX_RECIPIENT_GRID} gap-2 py-1 font-mono text-[12px]`}
        >
          <span>{formatInstant(r.acquiredAt)}</span>
          <span className={`${TABLE_NUM}`}>{formatQuantity(r.quantity)}</span>
          <span className={`${TABLE_NUM}`}>
            <DeferredAmount value={r.deferredLoss} />
          </span>
        </div>
      ))}
    </div>
  );
}
