import Decimal from "decimal.js";
import type { ReactNode } from "react";
import { Form, useSearchParams } from "react-router";

import {
  carriedParams,
  CONTRIBUTION_PARAM,
  DETAIL_PARAM,
  GOAL_PARAM,
  HORIZON_PARAM,
  MAX_HORIZON_YEARS,
  MIN_WINDOW_MONTHS,
  offPlanState,
  type ProjectionView,
  useCopy,
  useFormat,
} from "~/lib";
import type { ProjectionResult } from "~/core/projections";

import { Button } from "../ui/Button";
import { Hint } from "../ui/Hint";
import { Icon } from "../ui/icons";
import { NoteLink } from "../ui/NoteLink";
import { Section } from "../ui/Section";
import { Switch } from "../ui/Switch";

const FIELD =
  "h-9 w-full rounded-full border border-border bg-transparent px-4 font-mono text-[14px] text-text outline-none focus:border-muted";

const LABEL = "flex flex-col gap-1.5 text-[12px] text-muted";

const OWNED: readonly string[] = [
  HORIZON_PARAM,
  CONTRIBUTION_PARAM,
  GOAL_PARAM,
  DETAIL_PARAM,
];

export function ProjectionPanel({
  view,
  chart,
}: {
  view: ProjectionView;
  chart?: ReactNode;
}) {
  const t = useCopy();
  const copy = t.projection;
  const [params] = useSearchParams();

  if (view.problem === "no-target") {
    return <p className="text-[14px] text-muted">{copy.noTarget}</p>;
  }

  return (
    <>
      <div className="flex flex-wrap gap-x-12 gap-y-11">
        <Section
          title={copy.form.title}
          label={copy.form.title}
          className="min-w-0 flex-[1_1_260px]"
        >
          <Form method="get" className="flex flex-col gap-4">
            {carriedParams(params, OWNED).map(([key, value], index) => (
              <input key={index} type="hidden" name={key} value={value} />
            ))}
            <label className={LABEL}>
              {copy.form.horizon}
              <input
                name={HORIZON_PARAM}
                type="number"
                min="1"
                max={MAX_HORIZON_YEARS}
                step="1"
                autoComplete="off"
                defaultValue={view.horizonYears}
                className={FIELD}
              />
            </label>
            <label className={LABEL}>
              {copy.form.contribution}
              <input
                name={CONTRIBUTION_PARAM}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                defaultValue={view.contribution}
                className={FIELD}
              />
            </label>
            <label className={LABEL}>
              {copy.form.goal}
              <input
                name={GOAL_PARAM}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                defaultValue={view.goal ?? ""}
                placeholder={copy.form.goalPlaceholder}
                className={FIELD}
              />
            </label>
            <div className="flex items-center gap-1.5">
              <Switch name={DETAIL_PARAM} defaultChecked={view.extended}>
                {copy.form.detail}
              </Switch>
              <Hint
                label={copy.form.detailHint}
                name={copy.form.detail}
                className="shrink-0 text-muted"
              >
                <Icon.info size={16} />
              </Hint>
            </div>
            <Button type="submit" variant="primary" className="self-start">
              {copy.form.submit}
            </Button>
          </Form>
        </Section>

        <div className="flex min-w-0 flex-[2_1_620px] flex-col gap-11">
          {view.problem === "thin-window" ? (
            <ThinWindow view={view} />
          ) : view.problem !== null || view.result === null ? (
            <p className="border-t border-border-subtle pt-6 text-[14px] text-negative">
              {view.problem === "no-history" ? copy.noHistory : copy.noWindow}
            </p>
          ) : (
            <Result view={view} result={view.result} chart={chart} />
          )}
          {view.result !== null && view.goalAnswer !== null && (
            <GoalCard view={view} />
          )}
          <Warnings view={view} />
        </div>
      </div>

      {view.result !== null && <How view={view} result={view.result} />}
      <p className="text-[12px] text-muted">{copy.hypothesis}</p>
    </>
  );
}

function ThinWindow({ view }: { view: ProjectionView }) {
  const t = useCopy();
  const copy = t.projection.thinWindow;

  return (
    <div className="flex flex-col gap-3 rounded-[18px] bg-surface-2 px-5 py-4">
      <h3 className="text-[15px]">{copy.title}</h3>
      <div className="flex flex-col gap-2 text-[13px] leading-relaxed text-muted">
        <p>
          {copy.body(view.windowMonths, MIN_WINDOW_MONTHS, view.limitingName)}
        </p>
        <p>{copy.why(view.windowMonths, view.horizonYears)}</p>
        <p>{copy.fix(view.limitingName)}</p>
      </div>
    </div>
  );
}

function Figure({
  label,
  hint,
  strong = false,
  children,
  secondary,
}: {
  label: string;
  hint: string;
  strong?: boolean;
  children: ReactNode;
  secondary?: string;
}) {
  return (
    <div className="row-span-3 grid grid-rows-subgrid gap-y-2">
      <Hint
        label={hint}
        className="w-fit text-[12px] text-muted underline decoration-dotted underline-offset-2"
      >
        {label}
      </Hint>
      <div
        className={`self-end font-mono leading-none tracking-tight ${
          strong ? "text-[36px] font-light" : "text-[20px] text-body"
        }`}
      >
        {children}
      </div>
      <div className="text-[12px] text-muted">{secondary}</div>
    </div>
  );
}

function Result({
  view,
  result,
  chart,
}: {
  view: ProjectionView;
  result: ProjectionResult;
  chart: ReactNode;
}) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.projection.figures;
  const money = (value: string) => formatMoney(value, 0);
  const realRange = (low: string | null, high: string | null) =>
    low === null || high === null
      ? copy.noReal
      : copy.realRange(money(low), money(high));

  return (
    <Section label={copy.median(view.horizonYears)}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-x-10 gap-y-6">
        <Figure
          label={copy.median(view.horizonYears)}
          hint={copy.medianHint}
          strong
          secondary={
            result.p50Real === null
              ? copy.noReal
              : copy.real(money(result.p50Real))
          }
        >
          {money(result.p50)}
        </Figure>
        <Figure
          label={copy.range}
          hint={copy.rangeHint}
          secondary={realRange(result.p10Real, result.p90Real)}
        >
          {money(result.p10)} – {money(result.p90)}
        </Figure>
        {view.extended && (
          <Figure
            label={copy.quartiles}
            hint={copy.quartilesHint}
            secondary={realRange(result.p25Real, result.p75Real)}
          >
            {money(result.p25)} – {money(result.p75)}
          </Figure>
        )}
        {view.goal !== null && result.goalProbability !== null && (
          <Figure
            label={copy.probability}
            hint={copy.probabilityHint(money(view.goal))}
            strong
          >
            {formatPercent(result.goalProbability, 0)}
          </Figure>
        )}
      </div>
      {chart}
      <OffPlan view={view} result={result} />
    </Section>
  );
}

function OffPlan({
  view,
  result,
}: {
  view: ProjectionView;
  result: ProjectionResult;
}) {
  const { formatMoney } = useFormat();
  const t = useCopy();
  const copy = t.projection;
  if (view.offPlan.length === 0) return null;

  const total = view.offPlan.reduce(
    (sum, row) => sum.plus(row.value),
    new Decimal(0),
  );
  const unsimulatedTotal = view.unsimulated.reduce(
    (sum, row) => sum.plus(row.value),
    new Decimal(0),
  );
  const state = offPlanState(result);

  return (
    <details className="group text-[13px]">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-1.5 text-muted marker:hidden hover:text-text">
        <span className="font-mono">
          {copy.offPlan.summary(
            formatMoney(total.toFixed(2), 0),
            view.offPlan.length,
          )}
        </span>
        <span aria-hidden>·</span>
        <span className="underline decoration-dotted underline-offset-2">
          {copy.offPlan.show}
        </span>
        <Icon.chevronDown
          size={14}
          className="transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="flex flex-col gap-3 pt-3">
        <ul className="flex flex-col">
          {view.offPlan.map((row) => (
            <li
              key={row.instrumentId}
              className="flex justify-between gap-4 border-t border-border-subtle py-2 first:border-t-0"
            >
              <span className="truncate text-body">{row.name}</span>
              <span className="font-mono text-body">
                {formatMoney(row.value)}
              </span>
            </li>
          ))}
        </ul>
        <p className="leading-relaxed text-muted">
          {state === "simulated"
            ? copy.method.twoPots(formatMoney(result.offPlanValue))
            : state === "all-excluded"
              ? copy.method.allOffPlanExcluded
              : copy.method.noOffPlan}
        </p>
        {view.unsimulated.length > 0 && (
          <p className="leading-relaxed text-muted">
            {copy.unsimulated(
              view.unsimulated.map((row) => row.name).join(", "),
              formatMoney(unsimulatedTotal.toFixed(2)),
            )}
          </p>
        )}
      </div>
    </details>
  );
}

function Warnings({ view }: { view: ProjectionView }) {
  const { formatPercent } = useFormat();
  const copy = useCopy().projection;
  if (view.excluded.length === 0 && view.unpricedCount === 0) return null;

  return (
    <div className="flex flex-col gap-2 text-[12px] leading-relaxed text-negative">
      {view.excluded.length > 0 && (
        <p>
          {copy.excluded(
            view.excluded.map((line) => line.name).join(", "),
            formatPercent(view.coverage, 1),
          )}
        </p>
      )}
      {view.unpricedCount > 0 && <p>{copy.unpriced(view.unpricedCount)}</p>}
    </div>
  );
}

function GoalCard({ view }: { view: ProjectionView }) {
  const { formatMoney } = useFormat();
  const t = useCopy();
  const copy = t.projection.goal;
  const answer = view.goalAnswer;
  if (answer === null) return null;

  return (
    <Section
      title={copy.title(formatMoney(answer.amount))}
      label={copy.title(formatMoney(answer.amount))}
    >
      <ul className="flex flex-col gap-2 text-[14px] leading-relaxed text-body">
        <li>
          {answer.monthlyContribution === null
            ? copy.contributionUnreachable
            : copy.contribution(
                formatMoney(answer.monthlyContribution),
                view.horizonYears,
              )}
        </li>
        <li>
          {answer.horizonMonths === null
            ? copy.horizonUnreachable
            : answer.horizonMonths === 0
              ? copy.horizonNow
              : copy.horizon(
                  formatMoney(view.contribution),
                  t.projection.horizonLabel(answer.horizonMonths),
                )}
        </li>
      </ul>

      <p className="text-[12px] leading-relaxed text-muted">{copy.caveat}</p>
    </Section>
  );
}

function How({
  view,
  result,
}: {
  view: ProjectionView;
  result: ProjectionResult;
}) {
  const { formatMoney, formatPercent, formatQuantity } = useFormat();
  const t = useCopy();
  const copy = t.projection;
  const method = copy.method;
  const years =
    view.windowFrom === null || view.windowTo === null
      ? "—"
      : `${view.windowFrom.slice(0, 4)}–${view.windowTo.slice(0, 4)}`;

  return (
    <Section label={method.title}>
      <div className="flex flex-wrap gap-x-12 gap-y-6">
        <div className="flex min-w-0 flex-[1_1_280px] flex-col items-start gap-2">
          <h2 className="text-[18px] font-medium tracking-tight">
            {method.title}
          </h2>
          <p className="text-[13px] leading-relaxed text-muted">
            {copy.how.body}
          </p>
          <NoteLink title={copy.how.more} dialogTitle={method.title}>
            <ul className="flex flex-col gap-2 text-[14px] leading-relaxed text-body">
              <li>{method.resample}</li>
              <li>{method.window(result.windowMonths, view.limitingName)}</li>
              <li>
                {method.drift(
                  formatPercent(result.impliedAnnualReturn, 2),
                  view.horizonYears,
                )}
              </li>
              <li>{method.simulations(result.simulations, result.seed)}</li>
              {view.annualInflation !== null && (
                <li>
                  {method.inflation(formatPercent(view.annualInflation, 2))}
                </li>
              )}
              <li>{method.fixedWeights}</li>
              <li>
                {method.tailNoise(result.simulations, result.windowMonths)}
              </li>
            </ul>
          </NoteLink>
        </div>
        <HowFigure label={copy.how.contributed} hint={copy.how.contributedHint}>
          {formatMoney(result.contributed, 0)}
        </HowFigure>
        <HowFigure label={copy.how.window}>{years}</HowFigure>
        <HowFigure label={copy.how.paths}>
          {formatQuantity(String(result.simulations), 0)}
        </HowFigure>
      </div>
    </Section>
  );
}

function HowFigure({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-[1_1_180px] flex-col gap-1.5">
      {hint === undefined ? (
        <span className="text-[12px] text-muted">{label}</span>
      ) : (
        <Hint
          label={hint}
          className="w-fit text-[12px] text-muted underline decoration-dotted underline-offset-2"
        >
          {label}
        </Hint>
      )}
      <span className="font-mono text-[20px]">{children}</span>
    </div>
  );
}
