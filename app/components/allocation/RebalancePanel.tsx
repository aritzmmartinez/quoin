import Decimal from "decimal.js";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";

import {
  applyRebalance,
  CONTRIBUTION_PARAM,
  DRIFT_THRESHOLD_PARAM,
  parseContribution,
  parseDriftThreshold,
  type RebalanceBase,
  type RebalancePlan,
  type RebalanceRow,
  type RowInstrument,
  useCopy,
  useFormat,
} from "~/lib";

import { Hint } from "../ui/Hint";
import { InstrumentMark } from "../ui/InstrumentMark";
import { Section } from "../ui/Section";
import { TABLE_HEAD, TABLE_NUM, TABLE_ROW, TABLE_SCROLL } from "../ui/table";

const GRID =
  "grid-cols-[minmax(200px,1fr)_96px_112px] sm:grid-cols-[minmax(200px,1fr)_minmax(110px,150px)_104px_120px]";

const FIELD =
  "flex h-11 items-center gap-2 rounded-full border border-border px-4 focus-within:border-muted";

const INPUT =
  "min-w-0 flex-1 bg-transparent font-mono text-[15px] text-text outline-none";

const PILL =
  "inline-flex h-9 w-fit items-center rounded-full border border-border px-4 text-[13px] text-body transition-colors hover:bg-surface-2 hover:text-text";

function Mark({ row }: { row: RowInstrument & { name: string } }) {
  return (
    <InstrumentMark
      instrument={{
        type: row.type ?? "ETF",
        exposureKind: row.type ? row.exposureKind : null,
        name: row.name,
      }}
    />
  );
}

export function RebalancePanel({
  base,
  hasTarget,
}: {
  base: RebalanceBase | null;
  hasTarget: boolean;
}) {
  const t = useCopy();
  const copy = t.rebalance;
  const [params, setParams] = useSearchParams();
  const contribution =
    parseContribution(params) ?? base?.defaultContribution ?? "0";
  const driftThreshold = parseDriftThreshold(params);
  const plan = useMemo(
    () =>
      base === null ? null : applyRebalance(base, contribution, driftThreshold),
    [base, contribution, driftThreshold],
  );

  const setParam = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value.trim() === "") next.delete(key);
        else next.set(key, value.trim());
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  return (
    <>
      <section className="flex flex-wrap items-end justify-between gap-6 border-t border-border-subtle pt-6">
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-2">
          <h2 className="text-[18px] font-medium tracking-tight">
            {copy.title}
          </h2>
          <p className="text-[13px] leading-relaxed text-muted">{copy.intro}</p>
        </div>
        {plan !== null && (
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1.5 text-[12px] text-muted">
              {copy.amount}
              <span className={`${FIELD} w-48`}>
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  defaultValue={params.get(CONTRIBUTION_PARAM) ?? contribution}
                  onChange={(event) =>
                    setParam(CONTRIBUTION_PARAM, event.target.value)
                  }
                  className={INPUT}
                />
                <span aria-hidden className="text-[13px] text-muted">
                  €
                </span>
              </span>
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] text-muted">
              {copy.threshold}
              <span className={`${FIELD} w-32`}>
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  autoComplete="off"
                  defaultValue={new Decimal(driftThreshold)
                    .times(100)
                    .toString()}
                  onChange={(event) =>
                    setParam(DRIFT_THRESHOLD_PARAM, event.target.value)
                  }
                  className={INPUT}
                />
                <span aria-hidden className="text-[13px] text-muted">
                  %
                </span>
              </span>
            </label>
          </div>
        )}
      </section>

      {!hasTarget || plan === null ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-[14px] text-muted">{copy.noTarget}</p>
          <Link to="/target" className={PILL}>
            {copy.goToTarget}
          </Link>
        </div>
      ) : plan.rows.length === 0 ? (
        <p className="text-[14px] text-muted">{copy.empty}</p>
      ) : (
        <div className="flex flex-wrap gap-x-12 gap-y-11">
          <Split plan={plan} driftThreshold={driftThreshold} />
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-11">
            <Drift plan={plan} />
            <OffPlan plan={plan} />
          </div>
        </div>
      )}
    </>
  );
}

function usePoints() {
  const { formatQuantity } = useFormat();
  const copy = useCopy().rebalance;
  return (fraction: string, signed = false): string => {
    const value = new Decimal(fraction).times(100);
    const text = formatQuantity(value.abs().toFixed(1), 1);
    const sign = !signed || value.abs().lt(0.05) ? "" : value.isNeg() ? "−" : "+";
    return copy.points(`${sign}${text}`);
  };
}

function Split({
  plan,
  driftThreshold,
}: {
  plan: RebalancePlan;
  driftThreshold: string;
}) {
  const { formatMoney } = useFormat();
  const t = useCopy();
  const copy = t.rebalance;
  const total = plan.rows.reduce(
    (sum, row) => sum.plus(row.currentValue),
    new Decimal(0),
  );

  return (
    <Section
      title={copy.split}
      label={copy.split}
      className="min-w-0 flex-[2_1_620px]"
      actions={
        <span className="text-[13px] text-muted">
          {copy.total}{" "}
          <span className="font-mono text-text">
            {formatMoney(plan.contribution)}
          </span>
        </span>
      }
    >
      <div className={TABLE_SCROLL}>
        <div className="min-w-[456px]">
          <div className={`${TABLE_HEAD} ${GRID}`}>
            <span>{copy.columns.instrument}</span>
            <span className="hidden text-right sm:block">
              {copy.columns.current}
            </span>
            <Hint
              label={copy.driftHint}
              className="justify-self-end underline decoration-dotted underline-offset-2"
            >
              {copy.columns.drift}
            </Hint>
            <span className="text-right">{copy.columns.amount}</span>
          </div>
          <ul>
            {plan.rows.map((row) => (
              <Row key={row.instrumentId} row={row} total={total} />
            ))}
          </ul>
        </div>
      </div>
      <Notes plan={plan} driftThreshold={driftThreshold} />
      <p className="text-[12px] text-muted">{copy.hypothesis}</p>
    </Section>
  );
}

function Row({ row, total }: { row: RebalanceRow; total: Decimal }) {
  const { formatMoney, formatPercent } = useFormat();
  const points = usePoints();
  const t = useCopy();
  const copy = t.rebalance;
  const funded = Number(row.amount) > 0;
  const worsens = Number(row.driftAfter) > Number(row.driftBefore);
  const below =
    !total.isZero() &&
    new Decimal(row.currentValue).div(total).lt(row.targetWeight);
  const signedDrift = below
    ? new Decimal(row.driftBefore).negated().toString()
    : row.driftBefore;

  return (
    <li className={`${TABLE_ROW} ${GRID}`}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <Mark row={row} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-text">{row.name}</span>
          <span className="truncate font-mono text-[12px] text-muted">
            {copy.targetSuffix(formatPercent(row.targetWeight))}
          </span>
        </div>
        {worsens && (
          <Hint
            label={copy.worseningHint}
            className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-body"
          >
            {copy.worsening}
          </Hint>
        )}
      </div>

      <span className={`${TABLE_NUM} hidden text-body sm:block`}>
        {formatMoney(row.currentValue, 0)}
      </span>

      <span className={`${TABLE_NUM} text-body`}>
        {points(signedDrift, true)}
      </span>

      <span
        className={`${TABLE_NUM} text-[16px] ${funded ? "text-text" : "text-muted"}`}
      >
        {formatMoney(row.amount)}
      </span>
    </li>
  );
}

function Drift({ plan }: { plan: RebalancePlan }) {
  const { formatQuantity } = useFormat();
  const copy = useCopy().rebalance;
  const pts = (fraction: string) =>
    formatQuantity(new Decimal(fraction).times(100).toFixed(1), 1);

  return (
    <Section
      title={copy.totalDrift.title}
      label={copy.totalDrift.title}
    >
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[40px] font-extralight leading-none">
          {pts(plan.totalDriftBefore)}
        </span>
        <span className="text-[13px] text-muted">{copy.totalDrift.now}</span>
      </div>
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[24px] font-light leading-none">
          {pts(plan.totalDriftAfter)}
        </span>
        <span className="text-[13px] text-muted">{copy.totalDrift.after}</span>
      </div>
    </Section>
  );
}

function Notes({
  plan,
  driftThreshold,
}: {
  plan: RebalancePlan;
  driftThreshold: string;
}) {
  const { formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.rebalance;

  return (
    <div className="flex flex-col gap-2 text-[13px] leading-relaxed">
      <p className={plan.isOverThreshold ? "text-negative" : "text-muted"}>
        {(plan.isOverThreshold ? copy.overThreshold : copy.underThreshold)(
          formatPercent(plan.totalDriftBefore, 1),
          formatPercent(driftThreshold, 1),
        )}
      </p>
      {plan.unpriced.length > 0 && (
        <p className="text-negative">
          {copy.unpriced(plan.unpriced.join(", "))}
        </p>
      )}
    </div>
  );
}

function OffPlan({ plan }: { plan: RebalancePlan }) {
  const { formatMoney } = useFormat();
  const t = useCopy();
  const copy = t.rebalance;
  if (plan.offPlan.length === 0) return null;

  return (
    <Section
      title={copy.offPlan(plan.offPlan.length)}
      label={copy.offPlan(plan.offPlan.length)}
    >
      <p className="text-[13px] leading-relaxed text-muted">
        {copy.offPlanNote}
      </p>
      <ul className="flex flex-col gap-3">
        {plan.offPlan.map((row) => (
          <li key={row.instrumentId} className="flex items-center gap-3">
            <Mark row={row} />
            <span className="min-w-0 flex-1 truncate text-[14px]">
              {row.name}
            </span>
            <span className="shrink-0 font-mono text-[13px] text-muted">
              {formatMoney(row.value)}
            </span>
          </li>
        ))}
      </ul>
      <Link to="/target" className={PILL}>
        {copy.goToTarget}
      </Link>
    </Section>
  );
}
