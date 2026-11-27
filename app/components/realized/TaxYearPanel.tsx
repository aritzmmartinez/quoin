import Decimal from "decimal.js";
import { useNavigate, useSearchParams } from "react-router";

import {
  DASH,
  taxYearHref,
  type TaxInKindIncome,
  type TaxSavingsIncome,
  type TaxYearView,
  useCopy,
  useFormat,
} from "~/lib";
import { territoryRules, type TaxBracket, type Territory } from "~/core/tax";

import { InfoHint } from "../ui/Hint";
import { Section } from "../ui/Section";
import { Select } from "../ui/Select";
import { SignedMoney } from "../SignedMoney";
import { PendingDeferralsCard } from "./PendingDeferralsCard";
import { scalePosition } from "./scale-position";
import { TaxSaleItem } from "./TaxSaleItem";
import {
  TAX_DEFERRED_GRID,
  TAX_SALE_GRID,
  TAX_SALE_MIN_WIDTH,
} from "./tax-columns";

function TaxYearSelect({ years, year }: { years: number[]; year: number }) {
  const t = useCopy();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const copy = t.realized.fiscal;

  return (
    <Select
      label={copy.yearLabel}
      value={String(year)}
      options={years.map((y) => ({ value: String(y), label: String(y) }))}
      onChange={(value) => navigate(taxYearHref(params, Number(value)))}
    />
  );
}

export function TaxYearPanel({
  years,
  year,
  currentYear,
  territory,
  view,
}: {
  years: number[];
  year: number | null;
  currentYear: number;
  territory: Territory;
  view: TaxYearView | null;
}) {
  const { formatMoney } = useFormat();
  const t = useCopy();
  const copy = t.realized.fiscal;
  const { citations, lossCarryforwardYears, crossOffsetLimit } =
    territoryRules(territory);
  const crosses = !new Decimal(crossOffsetLimit).isZero();

  if (years.length === 0 || year === null) {
    return <p className="py-10 text-[14px] text-muted">{copy.noYears}</p>;
  }

  return (
    <div className="flex flex-col gap-12">
      <div className="flex items-center gap-2">
        <span aria-hidden className="text-[13px] text-muted">
          {copy.yearLabel}
        </span>
        <TaxYearSelect years={years} year={year} />
        <InfoHint size={18} name={copy.about} label={copy.intro[territory]} />
      </div>

      {view && (
        <>
          <section className="flex flex-col gap-8">
            <div className="flex flex-wrap gap-x-16 gap-y-6">
              <BigFigure label={copy.summary.netBase}>
                {formatMoney(view.savingsBase)}
              </BigFigure>
              <BigFigure label={copy.summary.quota}>
                {view.quota === null ? DASH : formatMoney(view.quota)}
              </BigFigure>
            </div>
            {view.scale && view.scale.brackets.length > 0 && (
              <ScaleBar
                brackets={view.scale.brackets}
                base={view.savingsBase}
              />
            )}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-x-10 gap-y-6">
              <SummaryFigure label={copy.summary.gainsBalance}>
                <SignedMoney value={view.netSavingsBase} />
              </SummaryFigure>
              <SummaryFigure label={copy.summary.incomeBalance}>
                <SignedMoney value={view.savingsIncome.finalNet} />
              </SummaryFigure>
              <SummaryFigure label={copy.summary.withheld}>
                {formatMoney(view.withholdings.total)}
              </SummaryFigure>
            </div>
            <div className="flex max-w-[80ch] flex-col gap-2 text-[12px] leading-relaxed text-muted">
              <p>{copy.summary.pools[territory]}</p>
              <p>{copy.summary.withheldNote}</p>
              {view.withholdings.interestWithoutWithholding && (
                <p className="text-body">
                  {copy.summary.interestWithoutWithholding}
                </p>
              )}
              <p>
                {view.scale
                  ? copy.summary.scale(view.scale.source)
                  : copy.summary.noScale}
                {view.scaleYear !== null && view.scaleYear < view.year && (
                  <>
                    {" "}
                    {copy.summary.scaleInForce(
                      view.scaleYear,
                      copy.territoryName[territory],
                    )}
                  </>
                )}
              </p>
            </div>
          </section>

          <Section
            title={copy.salesTitle}
            label={copy.salesTitle}
            actions={
              <span className="text-[12px] text-muted">
                {copy.net.counts(view.sales.length, view.affectedCount)}
              </span>
            }
          >
            <div className="flex max-w-xl flex-col gap-1.5">
              <NetLine label={copy.net.own} value={view.ownNet} />
              {view.nonComputableSum !== "0.00" && (
                <NetLine
                  label={copy.net.nonComputable(citations.repurchase)}
                  value={negate(view.nonComputableSum)}
                />
              )}
              {view.integratedSum !== "0.00" && (
                <NetLine
                  label={copy.net.integrated}
                  value={view.integratedSum}
                />
              )}
              <NetLine
                label={copy.net.computable}
                value={view.computableNet}
                strong
              />
            </div>

            {view.sales.length === 0 ? (
              <div className="flex flex-col gap-1.5 py-6">
                <div className="text-[15px]">{copy.empty.title}</div>
                <p className="max-w-md text-[13px] text-muted">
                  {view.savingsIncome.count > 0 || view.inKindIncome.count > 0
                    ? copy.empty.incomeBody
                    : copy.empty.body}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <div className={TAX_SALE_MIN_WIDTH}>
                  <div
                    role="row"
                    className={`grid ${TAX_SALE_GRID} items-center gap-2 py-2 text-[12px] text-muted`}
                  >
                    <span>{copy.columns.date}</span>
                    <span>{copy.columns.name}</span>
                    <span className="text-right">{copy.columns.quantity}</span>
                    <span className="text-right">
                      {copy.columns.grossAmount}
                    </span>
                    <span className="text-right">{copy.columns.fees}</span>
                    <span className="text-right">{copy.columns.costBasis}</span>
                    <span className="text-right">
                      {copy.columns.realizedPnL}
                    </span>
                    <span />
                  </div>
                  <ul>
                    {view.sales.map((sale) => (
                      <TaxSaleItem
                        key={sale.id}
                        sale={sale}
                        territory={territory}
                      />
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </Section>

          {view.integrations.length > 0 && (
            <DeferredCard
              title={copy.integrationsTitle}
              body={copy.integrationsBody(citations.repurchase)}
              columns={copy.integrationsColumns}
              rows={view.integrations.map((i) => ({
                key: `${i.integratedByEventId}:${i.originEventId}`,
                t: i.t,
                name: i.name,
                originT: i.originT,
                amount: i.amount,
              }))}
            />
          )}

          {view.pending.length > 0 && (
            <PendingDeferralsCard
              citation={citations.repurchase}
              year={view.year}
              groups={view.pendingBySale}
            />
          )}

          {(view.savingsIncome.count > 0 ||
            view.savingsIncome.finalNet !== "0") && (
            <SavingsIncomeCard
              income={view.savingsIncome}
              territory={territory}
              current={view.year === currentYear}
            />
          )}

          {view.inKindIncome.count > 0 && (
            <InKindIncomeCard income={view.inKindIncome} />
          )}

          <Section
            title={copy.carryforwardTitle(
              lossCarryforwardYears,
              citations.gainsCarryforward,
            )}
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-140 font-mono text-[13px]">
                <thead>
                  <tr className="text-left font-sans text-[12px] text-muted">
                    <th className="py-2 pr-2 font-normal">
                      {copy.carryforwardColumns.year}
                    </th>
                    <th className="py-2 pr-2 font-normal text-right">
                      {copy.carryforwardColumns.ownNet}
                    </th>
                    <th className="py-2 pr-2 font-normal text-right">
                      {copy.carryforwardColumns.consumedFromCarryforward}
                    </th>
                    {crosses && (
                      <>
                        <th className="py-2 pr-2 font-normal text-right">
                          {copy.carryforwardColumns.crossOffset}
                        </th>
                        <th className="py-2 pr-2 font-normal text-right">
                          {copy.carryforwardColumns.absorbedFromOther}
                        </th>
                        <th className="py-2 pr-2 font-normal text-right">
                          {copy.carryforwardColumns.crossedToOther}
                        </th>
                      </>
                    )}
                    <th className="py-2 pr-2 font-normal text-right">
                      {copy.carryforwardColumns.finalNet}
                    </th>
                    <th className="py-2 text-right font-normal">
                      {copy.carryforwardColumns.pendingLossRemaining}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {view.carryforward.map((step) => (
                    <tr
                      key={step.year}
                      className={`border-t border-border-subtle ${
                        step.year === view.year ? "text-text" : "text-body"
                      }`}
                    >
                      <td className="py-3 pr-2">{step.year}</td>
                      <td className="py-3 pr-2 text-right">
                        <SignedMoney value={step.ownNet} />
                      </td>
                      <td className="py-3 pr-2 text-right">
                        {formatMoney(step.consumedFromCarryforward)}
                      </td>
                      {crosses && (
                        <>
                          <td className="py-3 pr-2 text-right">
                            <SignedMoney value={step.crossOffset} />
                          </td>
                          <td className="py-3 pr-2 text-right">
                            {formatMoney(step.absorbedFromOther)}
                          </td>
                          <td className="py-3 pr-2 text-right">
                            {formatMoney(step.crossedToOther)}
                          </td>
                        </>
                      )}
                      <td className="py-3 pr-2 text-right">
                        <SignedMoney value={step.finalNet} />
                      </td>
                      <td className="py-3 text-right">
                        {formatMoney(step.pendingLossRemaining)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}

function SummaryFigure({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] text-muted">{label}</span>
      <span className="font-mono text-[20px]">{children}</span>
    </div>
  );
}

function BigFigure({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="font-mono text-[44px] font-extralight leading-none tracking-[-0.03em]">
        {children}
      </span>
    </div>
  );
}

function ScaleBar({
  brackets,
  base,
}: {
  brackets: readonly TaxBracket[];
  base: string;
}) {
  const { formatMoney, formatPercent } = useFormat();
  const copy = useCopy().realized.fiscal.summary;
  const at = scalePosition(brackets, base) * 100;

  return (
    <div className="flex max-w-3xl flex-col gap-2">
      <span className="text-[12px] text-muted">{copy.scaleBar}</span>
      <div className="relative flex h-9 gap-1">
        {brackets.map((bracket) => (
          <span
            key={bracket.from}
            className="flex flex-1 items-center rounded-full bg-border-subtle px-3 font-mono text-[12px] text-muted"
          >
            {formatPercent(bracket.rate, 0)}
          </span>
        ))}
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 rounded-full bg-dn-1/15 ring-1 ring-inset ring-dn-1"
          style={{ width: `${at}%` }}
        />
      </div>
      <div className="flex font-mono text-[11px] text-muted">
        {brackets.map((bracket) => (
          <span key={bracket.from} className="flex-1">
            {formatMoney(bracket.from, 0)}
          </span>
        ))}
      </div>
    </div>
  );
}

function SavingsIncomeCard({
  income,
  territory,
  current,
}: {
  income: TaxSavingsIncome;
  territory: Territory;
  current: boolean;
}) {
  const { formatMoney } = useFormat();
  const copy = useCopy().realized.fiscal.savingsIncome;
  const limit = territoryRules(territory).dividendExemption?.limit;
  return (
    <FiguresCard
      title={copy.title}
      body={copy.body[territory]}
      figures={[
        { label: copy.count, value: String(income.count) },
        { label: copy.gross, value: formatMoney(income.gross) },
        ...(income.exemptSource !== null
          ? [{ label: copy.exempt, value: formatMoney(income.exempt) }]
          : []),
        { label: copy.finalNet, value: formatMoney(income.finalNet) },
      ]}
      notes={[
        ...(income.exemptSource !== null && limit !== undefined
          ? [copy.exemptNote(income.exemptSource, formatMoney(limit, 0))]
          : []),
        ...(current ? [copy.decemberInterest] : []),
      ]}
    />
  );
}

function InKindIncomeCard({ income }: { income: TaxInKindIncome }) {
  const { formatMoney } = useFormat();
  const copy = useCopy().realized.fiscal.inKind;
  return (
    <FiguresCard
      title={copy.title}
      body={copy.body}
      figures={[
        { label: copy.count, value: String(income.count) },
        { label: copy.gross, value: formatMoney(income.gross) },
        { label: copy.withheld, value: formatMoney(income.withheld) },
      ]}
    />
  );
}

function FiguresCard({
  title,
  body,
  figures,
  notes = [],
}: {
  title: string;
  body: string;
  figures: { label: string; value: string }[];
  notes?: string[];
}) {
  return (
    <Section title={title} label={title}>
      <p className="max-w-[80ch] text-[13px] leading-relaxed text-muted">
        {body}
      </p>
      <dl
        className={`grid gap-4 ${figures.length > 3 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}
      >
        {figures.map((f) => (
          <div key={f.label}>
            <dt className="text-[12px] text-muted">{f.label}</dt>
            <dd className="mt-1.5 font-mono text-[18px]">{f.value}</dd>
          </div>
        ))}
      </dl>
      {notes.map((note) => (
        <p key={note} className="text-[12px] leading-relaxed text-muted">
          {note}
        </p>
      ))}
    </Section>
  );
}

function negate(value: string): string {
  return new Decimal(value).negated().toFixed(2);
}

function NetLine({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex justify-between gap-4 text-[13px] ${strong ? "border-t border-border-subtle pt-2 text-text" : "text-muted"}`}
    >
      <span>{label}</span>
      <span className="font-mono">
        <SignedMoney value={value} />
      </span>
    </div>
  );
}

function DeferredCard({
  title,
  body,
  columns,
  rows,
}: {
  title: string;
  body: string;
  columns: { t: string; name: string; origin: string; amount: string };
  rows: {
    key: string;
    t: string;
    name: string;
    originT: string;
    amount: string;
  }[];
}) {
  const { formatInstant } = useFormat();

  return (
    <Section title={title} label={title}>
      <p className="max-w-[80ch] text-[13px] leading-relaxed text-muted">
        {body}
      </p>
      <div className="overflow-x-auto">
        <div className="min-w-140">
          <div
            role="row"
            className={`grid ${TAX_DEFERRED_GRID} gap-2 py-2 text-[12px] text-muted`}
          >
            <span>{columns.t}</span>
            <span>{columns.name}</span>
            <span>{columns.origin}</span>
            <span className="text-right">{columns.amount}</span>
          </div>
          {rows.map((row) => (
            <div
              key={row.key}
              role="row"
              className={`grid ${TAX_DEFERRED_GRID} gap-2 border-t border-border-subtle py-3 text-[13px]`}
            >
              <span className="font-mono">{formatInstant(row.t)}</span>
              <span className="truncate">{row.name}</span>
              <span className="font-mono">{formatInstant(row.originT)}</span>
              <span className="text-right font-mono">
                <SignedMoney value={row.amount} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
