import Decimal from "decimal.js";
import { useNavigate, useSearchParams } from "react-router";

import {
  DASH,
  gainsAndLosses,
  paginate,
  parsePage,
  taxYearHref,
  type TaxInKindIncome,
  type TaxYearView,
  useCopy,
  useFormat,
} from "~/lib";
import {
  type SavingsIncomeByType,
  territoryRules,
  type TaxBracket,
  type Territory,
} from "~/core/tax";

import { MeterBar } from "../ui/MeterBar";
import { NoteLink } from "../ui/NoteLink";
import { Pagination } from "../ui/Pagination";
import { Section } from "../ui/Section";
import { Select } from "../ui/Select";
import {
  TABLE_HEAD,
  TABLE_MONO,
  TABLE_NUM,
  TABLE_ROW,
  TABLE_SCROLL,
  TABLE_TD,
  TABLE_TH,
} from "../ui/table";
import { SignedMoney } from "../SignedMoney";
import { PendingDeferralsCard } from "./PendingDeferralsCard";
import { scaleLayout } from "./scale-layout";
import { TaxSaleItem } from "./TaxSaleItem";
import {
  TAX_DEFERRED_GRID,
  TAX_DEFERRED_MIN_WIDTH,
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
  incomeByType,
  pageSize,
}: {
  years: number[];
  year: number | null;
  currentYear: number;
  territory: Territory;
  view: TaxYearView | null;
  incomeByType: SavingsIncomeByType | null;
  pageSize: number;
}) {
  const { formatMoney } = useFormat();
  const t = useCopy();
  const [params] = useSearchParams();
  const salesPage = paginate(view?.sales ?? [], parsePage(params), pageSize);
  const copy = t.realized.fiscal;
  const { citations, lossCarryforwardYears, crossOffsetLimit } =
    territoryRules(territory);
  const crosses = !new Decimal(crossOffsetLimit).isZero();
  const exemptionLimit = territoryRules(territory).dividendExemption?.limit;
  const split = gainsAndLosses(view?.sales.map((s) => s.realizedPnL) ?? []);
  const step = view?.carryforward.find((row) => row.year === view.year);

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
      </div>

      {view && (
        <>
          <div className="flex flex-wrap gap-x-12 gap-y-11">
            <Section
              label={copy.summary.netBase}
              className="min-w-0 flex-[2_1_620px] gap-6"
            >
              <div className="flex flex-wrap justify-between gap-6">
                <BigFigure label={copy.summary.netBase}>
                  {formatMoney(view.savingsBase)}
                </BigFigure>
                <BigFigure label={copy.summary.quota} end>
                  {view.quota === null ? DASH : formatMoney(view.quota)}
                </BigFigure>
              </div>
              {view.scale && view.scale.brackets.length > 0 && (
                <ScaleBar
                  brackets={view.scale.brackets}
                  base={view.savingsBase}
                />
              )}
            </Section>

            <Section
              title={copy.summary.withheldTitle}
              label={copy.summary.withheldTitle}
              className="min-w-0 flex-[1_1_300px]"
            >
              <span className="font-mono text-[30px] font-light leading-none">
                {formatMoney(view.withholdings.total)}
              </span>
              <p className="text-[13px] leading-relaxed text-muted">
                {copy.summary.withheldShort}
              </p>
              {view.withholdings.interestWithoutWithholding && (
                <p className="text-[13px] leading-relaxed text-body">
                  {copy.summary.interestWithoutWithholding}
                </p>
              )}
            </Section>

            <Section
              label={copy.summary.gainsTitle}
              title={
                <BlockTitle
                  title={copy.summary.gainsTitle}
                  value={view.netSavingsBase}
                />
              }
              className="min-w-0 flex-[1_1_300px]"
            >
              <div className="flex flex-col gap-3">
                <BlockLine
                  label={copy.summary.gains}
                  value={<SignedMoney value={split.gains} />}
                />
                <BlockLine
                  label={copy.summary.losses}
                  value={<SignedMoney value={split.losses} />}
                />
                {view.nonComputableSum !== "0.00" && (
                  <BlockLine
                    label={copy.net.nonComputable(citations.repurchase)}
                    value={
                      <SignedMoney value={negate(view.nonComputableSum)} />
                    }
                  />
                )}
                {view.integratedSum !== "0.00" && (
                  <BlockLine
                    label={copy.net.integrated}
                    value={<SignedMoney value={view.integratedSum} />}
                  />
                )}
                {step &&
                  !new Decimal(step.consumedFromCarryforward).isZero() && (
                    <BlockLine
                      label={copy.summary.consumed}
                      value={formatMoney(step.consumedFromCarryforward)}
                      muted
                    />
                  )}
              </div>
            </Section>

            <Section
              label={copy.summary.incomeTitle}
              title={
                <BlockTitle
                  title={copy.summary.incomeTitle}
                  value={view.savingsIncome.finalNet}
                />
              }
              className="min-w-0 flex-[1_1_300px]"
            >
              <div className="flex flex-col gap-3">
                <BlockLine
                  label={copy.savingsIncome.count}
                  value={String(view.savingsIncome.count)}
                />
                <BlockLine
                  label={copy.savingsIncome.gross}
                  value={formatMoney(view.savingsIncome.gross)}
                />
                {incomeByType !== null &&
                  (["interest", "saveback", "dividends"] as const)
                    .filter((key) => !new Decimal(incomeByType[key]).isZero())
                    .map((key) => (
                      <BlockLine
                        key={key}
                        label={copy.savingsIncome.byType[key]}
                        value={formatMoney(incomeByType[key])}
                        muted
                      />
                    ))}
                {view.savingsIncome.exemptSource !== null && (
                  <BlockLine
                    label={copy.savingsIncome.exempt}
                    value={formatMoney(view.savingsIncome.exempt)}
                    muted
                  />
                )}
              </div>
              {exemptionLimit !== undefined &&
                view.savingsIncome.exemptSource !== null && (
                  <div className="flex flex-col gap-2">
                    <MeterBar
                      segments={[
                        {
                          width: Math.min(
                            100,
                            new Decimal(view.savingsIncome.exempt)
                              .div(exemptionLimit)
                              .times(100)
                              .toNumber(),
                          ),
                          color: "var(--color-dn-1)",
                        },
                      ]}
                      className="h-1.5"
                    />
                    <span className="text-[12px] text-muted">
                      {copy.summary.exemptionUsed(
                        formatMoney(view.savingsIncome.exempt),
                        formatMoney(exemptionLimit, 0),
                      )}
                    </span>
                  </div>
                )}
              {view.year === currentYear && (
                <p className="text-[12px] leading-relaxed text-muted">
                  {copy.savingsIncome.decemberInterest}
                </p>
              )}
            </Section>

            <Section
              title={copy.summary.howTitle}
              label={copy.summary.howTitle}
              className="min-w-0 flex-[1_1_300px]"
            >
              <p className="text-[13px] leading-relaxed text-muted">
                {copy.summary.how[territory]}
              </p>
              <NoteLink
                title={copy.about}
                className="self-start text-[13px] text-muted"
              >
                <div className="flex flex-col gap-3 text-[14px] leading-relaxed text-body">
                  <p>{copy.intro[territory]}</p>
                  <p>{copy.summary.pools[territory]}</p>
                  <p>{copy.savingsIncome.body[territory]}</p>
                  {view.savingsIncome.exemptSource !== null &&
                    exemptionLimit !== undefined && (
                      <p>
                        {copy.savingsIncome.exemptNote(
                          view.savingsIncome.exemptSource,
                          formatMoney(exemptionLimit, 0),
                        )}
                      </p>
                    )}
                  {view.costUpdate?.source && (
                    <p>{copy.summary.costUpdate(view.costUpdate.source)}</p>
                  )}
                  <p>{copy.summary.withheldNote}</p>
                  <p>
                    {view.scale
                      ? copy.summary.scale(view.scale.source)
                      : copy.summary.noScale}
                    {view.scaleYear !== null && view.scaleYear < view.year && (
                      <>
                        {" "}
                        {copy.summary.scaleInForce(
                          view.scaleYear,
                          t.labels.residenceInline[territory],
                        )}
                      </>
                    )}
                  </p>
                </div>
              </NoteLink>
            </Section>
          </div>

          <Section
            title={copy.salesTitle}
            label={copy.salesTitle}
            actions={
              <span className="text-[12px] text-muted">
                {copy.net.counts(view.sales.length, view.affectedCount)}
              </span>
            }
          >
            {view.sales.length > 0 && view.costUpdate?.source === null && (
              <p className="text-[13px] leading-relaxed text-body">
                {copy.summary.costUpdateMissing(view.year)}
              </p>
            )}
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
              <div className={TABLE_SCROLL}>
                <div className={TAX_SALE_MIN_WIDTH}>
                  <div role="row" className={`${TABLE_HEAD} ${TAX_SALE_GRID}`}>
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
                    {salesPage.items.map((sale) => (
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
            <Pagination info={salesPage.info} />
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

          {view.inKindIncome.count > 0 && (
            <InKindIncomeCard income={view.inKindIncome} />
          )}

          <Section
            title={copy.carryforwardTitle(
              lossCarryforwardYears,
              citations.gainsCarryforward,
            )}
          >
            <div className={TABLE_SCROLL}>
              <table className="w-full min-w-160 tabular-nums">
                <thead>
                  <tr className="text-left">
                    <th className={TABLE_TH}>
                      {copy.carryforwardColumns.year}
                    </th>
                    <th className={`${TABLE_TH} text-right`}>
                      {copy.carryforwardColumns.ownNet}
                    </th>
                    <th className={`${TABLE_TH} text-right`}>
                      {copy.carryforwardColumns.consumedFromCarryforward}
                    </th>
                    {crosses && (
                      <>
                        <th className={`${TABLE_TH} text-right`}>
                          {copy.carryforwardColumns.crossOffset}
                        </th>
                        <th className={`${TABLE_TH} text-right`}>
                          {copy.carryforwardColumns.absorbedFromOther}
                        </th>
                        <th className={`${TABLE_TH} text-right`}>
                          {copy.carryforwardColumns.crossedToOther}
                        </th>
                      </>
                    )}
                    <th className={`${TABLE_TH} text-right`}>
                      {copy.carryforwardColumns.finalNet}
                    </th>
                    <th className={`${TABLE_TH} text-right`}>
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
                      <td className={`${TABLE_TD} font-mono`}>{step.year}</td>
                      <td className={`${TABLE_TD} text-right font-mono`}>
                        <SignedMoney value={step.ownNet} />
                      </td>
                      <td className={`${TABLE_TD} text-right font-mono`}>
                        {formatMoney(step.consumedFromCarryforward)}
                      </td>
                      {crosses && (
                        <>
                          <td className={`${TABLE_TD} text-right font-mono`}>
                            <SignedMoney value={step.crossOffset} />
                          </td>
                          <td className={`${TABLE_TD} text-right font-mono`}>
                            {formatMoney(step.absorbedFromOther)}
                          </td>
                          <td className={`${TABLE_TD} text-right font-mono`}>
                            {formatMoney(step.crossedToOther)}
                          </td>
                        </>
                      )}
                      <td className={`${TABLE_TD} text-right font-mono`}>
                        <SignedMoney value={step.finalNet} />
                      </td>
                      <td className={`${TABLE_TD} text-right font-mono`}>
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

function BigFigure({
  label,
  end = false,
  children,
}: {
  label: string;
  end?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-2 ${end ? "sm:items-end" : ""}`}>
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
  const segments = scaleLayout(brackets, base);
  const last = segments.length - 1;

  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-[12px] text-muted">{copy.scaleBar}</span>
      <div className="flex h-10 gap-1">
        {segments.map((segment, i) => (
          <div
            key={segment.from}
            className={`relative min-w-10 overflow-hidden bg-border-subtle ${
              i === 0 ? "rounded-l-tile" : ""
            } ${i === last ? "rounded-r-tile" : ""} ${
              i !== 0 && i !== last ? "rounded-xs" : ""
            }`}
            style={{ flexGrow: segment.width, flexBasis: 0 }}
            title={segment.broken ? copy.scaleCut : undefined}
          >
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 bg-dn-1"
              style={{ width: `${segment.fill * 100}%` }}
            />
            <span
              className={`absolute left-2 top-1/2 -translate-y-1/2 font-mono text-[12px] ${
                segment.fill >= 0.5 ? "text-on-accent" : "text-muted"
              }`}
            >
              {formatPercent(segment.rate, 1).replace(/[.,]0(?=\s?%)/, "")}
            </span>
            {segment.broken && (
              <span
                aria-hidden
                className="absolute inset-y-0 right-3 w-1.5 -skew-x-12 border-x border-bg bg-transparent"
              />
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-1 font-mono text-[11px] text-muted">
        {segments.map((segment) => (
          <span
            key={segment.from}
            className="min-w-10 truncate"
            style={{ flexGrow: segment.width, flexBasis: 0 }}
          >
            {formatMoney(segment.from, 0)}
          </span>
        ))}
      </div>
    </div>
  );
}

function BlockTitle({ title, value }: { title: string; value: string }) {
  return (
    <span className="flex w-full items-baseline justify-between gap-4">
      <span>{title}</span>
      <span className="font-mono text-[15px] font-normal">
        <SignedMoney value={value} />
      </span>
    </span>
  );
}

function BlockLine({
  label,
  value,
  muted = false,
}: {
  label: string;
  value: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-[14px]">
      <span className="text-body">{label}</span>
      <span className={`shrink-0 font-mono ${muted ? "text-muted" : ""}`}>
        {value}
      </span>
    </div>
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
      <div className={TABLE_SCROLL}>
        <div className={TAX_DEFERRED_MIN_WIDTH}>
          <div role="row" className={`${TABLE_HEAD} ${TAX_DEFERRED_GRID}`}>
            <span>{columns.t}</span>
            <span>{columns.name}</span>
            <span>{columns.origin}</span>
            <span className="text-right">{columns.amount}</span>
          </div>
          {rows.map((row) => (
            <div
              key={row.key}
              role="row"
              className={`${TABLE_ROW} ${TAX_DEFERRED_GRID}`}
            >
              <span className={TABLE_MONO}>{formatInstant(row.t)}</span>
              <span className="truncate">{row.name}</span>
              <span className={TABLE_MONO}>{formatInstant(row.originT)}</span>
              <span className={TABLE_NUM}>
                <SignedMoney value={row.amount} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
