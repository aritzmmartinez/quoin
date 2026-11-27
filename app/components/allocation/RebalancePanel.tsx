import Decimal from "decimal.js";
import { Form, useSearchParams } from "react-router";

import {
  carriedParams,
  CONTRIBUTION_PARAM,
  DRIFT_THRESHOLD_PARAM,
  type RebalancePlan,
  type RebalanceRow,
  type RowInstrument,
  useCopy,
  useFormat,
} from "~/lib";

import { Button } from "../ui/Button";
import { Hint } from "../ui/Hint";
import { Icon } from "../ui/icons";
import { InstrumentMark } from "../ui/InstrumentMark";
import { MeterBar } from "../ui/MeterBar";
import { Section } from "../ui/Section";
import { TABLE_HEAD, TABLE_NUM, TABLE_ROW, TABLE_SCROLL } from "../ui/table";

const GRID =
  "grid-cols-[minmax(0,1fr)_120px_112px] sm:grid-cols-[minmax(0,1fr)_minmax(110px,150px)_128px_120px]";

const FIELD =
  "flex h-9 items-center gap-2 rounded-full border border-border px-4 focus-within:border-muted";

const INPUT =
  "min-w-0 bg-transparent font-mono text-[14px] text-text outline-none";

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
  plan,
  hasTarget,
  driftThreshold,
}: {
  plan: RebalancePlan | null;
  hasTarget: boolean;
  driftThreshold: string;
}) {
  const t = useCopy();
  const copy = t.rebalance;
  const [params] = useSearchParams();
  const driftPercent = new Decimal(driftThreshold).times(100).toString();

  return (
    <>
      <section className="flex flex-wrap items-end justify-between gap-6 border-t border-border-subtle pt-6">
        <div className="flex max-w-[60ch] flex-col gap-2">
          <h2 className="text-[18px] font-medium tracking-tight">
            {copy.title}
          </h2>
          <p className="text-[13px] leading-relaxed text-muted">{copy.intro}</p>
        </div>
        {hasTarget && (
          <Form method="get" className="flex flex-wrap items-end gap-3">
            {carriedParams(params).map(([key, value], index) => (
              <input key={index} type="hidden" name={key} value={value} />
            ))}
            <label className="flex flex-col gap-1.5 text-[12px] text-muted">
              {copy.amount}
              <span className={FIELD}>
                <input
                  name={CONTRIBUTION_PARAM}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  defaultValue={plan?.contribution ?? ""}
                  placeholder={copy.amountPlaceholder}
                  className={`${INPUT} w-24`}
                />
                <span aria-hidden className="text-muted">
                  €
                </span>
              </span>
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] text-muted">
              {copy.threshold}
              <span className={FIELD}>
                <input
                  name={DRIFT_THRESHOLD_PARAM}
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  autoComplete="off"
                  defaultValue={driftPercent}
                  className={`${INPUT} w-14`}
                />
              </span>
            </label>
            <Button type="submit" variant="primary">
              {copy.submit}
            </Button>
          </Form>
        )}
      </section>

      {!hasTarget ? (
        <p className="text-[14px] text-muted">{copy.noTarget}</p>
      ) : plan === null ? (
        <p className="text-[14px] text-muted">{copy.prompt}</p>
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
  const peak = plan.rows.reduce((max, r) => Math.max(max, Number(r.share)), 0);

  return (
    <Section
      title={copy.columns.amount}
      label={copy.columns.amount}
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
        <div className="min-w-120">
          <div className={`${TABLE_HEAD} ${GRID}`}>
            <span>{copy.columns.instrument}</span>
            <span className="text-right">{copy.columns.amount}</span>
            <span className="hidden text-right sm:block">
              {copy.columns.current}
            </span>
            <Hint
              label={copy.driftHint}
              className="justify-self-end underline decoration-dotted underline-offset-2"
            >
              {copy.columns.drift}
            </Hint>
          </div>
          <ul>
            {plan.rows.map((row) => (
              <Row key={row.instrumentId} row={row} peak={peak} />
            ))}
          </ul>
        </div>
      </div>
      <Notes plan={plan} driftThreshold={driftThreshold} />
      <p className="text-[12px] text-muted">{copy.hypothesis}</p>
    </Section>
  );
}

function Row({ row, peak }: { row: RebalanceRow; peak: number }) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.rebalance;
  const funded = Number(row.amount) > 0;
  const worsens = Number(row.driftAfter) > Number(row.driftBefore);

  return (
    <li className={`${TABLE_ROW} ${GRID}`}>
      <div className="flex min-w-0 items-center gap-3">
        <Mark row={row} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-text">{row.name}</span>
          {worsens ? (
            <Hint
              label={copy.worseningHint}
              className="flex w-fit items-center gap-1 text-[12px] text-muted"
            >
              <Icon.info size={13} />
              {copy.worsening}
            </Hint>
          ) : (
            <span className="truncate font-mono text-[12px] text-muted">
              {row.instrumentId}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span
          className={`${TABLE_NUM} text-right ${funded ? "text-text" : "text-muted"}`}
        >
          {formatMoney(row.amount)}
        </span>
        <MeterBar
          className="h-1"
          segments={[
            {
              width: peak === 0 ? 0 : (Number(row.share) / peak) * 100,
              color: "var(--color-dn-1)",
            },
          ]}
          label={formatPercent(row.share, 1)}
        />
      </div>

      <div className="hidden text-right sm:block">
        <div className={`${TABLE_NUM} text-body`}>
          {formatMoney(row.currentValue)}
        </div>
        <div className="font-mono text-[11px] text-muted">
          {copy.targetSuffix(formatPercent(row.targetWeight))}
        </div>
      </div>

      <span className={`${TABLE_NUM} text-right text-muted`}>
        {copy.driftArrow(
          formatPercent(row.driftBefore, 1),
          formatPercent(row.driftAfter, 1),
        )}
      </span>
    </li>
  );
}

function Drift({ plan }: { plan: RebalancePlan }) {
  const { formatPercent } = useFormat();
  const copy = useCopy().rebalance;
  return (
    <Section title={copy.columns.drift} label={copy.columns.drift}>
      <div className="flex items-baseline gap-4 font-mono font-extralight">
        <span className="text-[40px] leading-none">
          {formatPercent(plan.totalDriftBefore, 1)}
        </span>
        <Icon.chevronRight size={20} className="self-center text-muted" />
        <span className="text-[40px] leading-none">
          {formatPercent(plan.totalDriftAfter, 1)}
        </span>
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
    </Section>
  );
}
