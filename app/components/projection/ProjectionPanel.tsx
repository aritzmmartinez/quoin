import Decimal from "decimal.js";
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

import { Checkbox } from "../ui/Checkbox";
import { Hint } from "../ui/Hint";
import { Icon } from "../ui/icons";
import { Section } from "../ui/Section";
import { NoteLink } from "../ui/NoteLink";
import { Button } from "../ui/Button";

const FIELD =
  "h-9 w-full rounded-full border border-border bg-transparent px-4 font-mono text-[14px] text-text outline-none focus:border-muted";

const LABEL = "flex flex-col gap-1.5 text-[12px] text-muted";

const OWNED: readonly string[] = [
  HORIZON_PARAM,
  CONTRIBUTION_PARAM,
  GOAL_PARAM,
  DETAIL_PARAM,
];

export function ProjectionPanel({ view }: { view: ProjectionView }) {
  const t = useCopy();
  const copy = t.projection;
  const [params] = useSearchParams();

  if (view.problem === "no-target") {
    return (
      <>
        <Intro />
        <p className="text-[14px] text-muted">{copy.noTarget}</p>
      </>
    );
  }

  return (
    <>
      <Intro />
      <div className="flex flex-wrap gap-x-12 gap-y-11">
        <Section label={copy.title} className="min-w-0 flex-[1_1_260px]">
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
              <Checkbox name={DETAIL_PARAM} defaultChecked={view.extended}>
                {copy.form.detail}
              </Checkbox>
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
            <Bands view={view} />
          )}
          {view.result !== null && view.goalAnswer !== null && (
            <GoalCard view={view} />
          )}
          <Notes view={view} />
        </div>
      </div>
    </>
  );
}

function Intro() {
  const copy = useCopy().projection;
  return (
    <p className="max-w-[80ch] text-[13px] leading-relaxed text-muted">
      {copy.intro}
    </p>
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

function Bands({ view }: { view: ProjectionView }) {
  const { formatMoney } = useFormat();
  const t = useCopy();
  const copy = t.projection;
  const result = view.result;
  if (result === null) return null;

  const bands = [
    {
      label: copy.bands.p10,
      hint: copy.bands.p10Hint,
      value: result.p10,
      real: result.p10Real,
      strong: false,
    },
    ...(view.extended
      ? [
          {
            label: copy.bands.p25,
            hint: copy.bands.p25Hint,
            value: result.p25,
            real: result.p25Real,
            strong: false,
          },
        ]
      : []),
    {
      label: copy.bands.p50,
      hint: copy.bands.p50Hint,
      value: result.p50,
      real: result.p50Real,
      strong: true,
    },
    ...(view.extended
      ? [
          {
            label: copy.bands.p75,
            hint: copy.bands.p75Hint,
            value: result.p75,
            real: result.p75Real,
            strong: false,
          },
        ]
      : []),
    {
      label: copy.bands.p90,
      hint: copy.bands.p90Hint,
      value: result.p90,
      real: result.p90Real,
      strong: false,
    },
  ];

  return (
    <Section
      title={copy.bands.title(view.horizonYears)}
      label={copy.bands.title(view.horizonYears)}
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,170px),1fr))] gap-x-10 gap-y-6">
        {bands.map((band) => (
          <div key={band.label} className="flex flex-col gap-2">
            <Hint
              label={band.hint}
              className="w-fit text-[12px] text-muted underline decoration-dotted underline-offset-2"
            >
              {band.label}
            </Hint>
            <div
              className={`font-mono leading-none tracking-tight ${
                band.strong
                  ? "text-[40px] font-extralight"
                  : "text-[24px] font-light text-body"
              }`}
            >
              {formatMoney(band.value)}
            </div>
            <div className="text-[12px] text-muted">
              {band.real === null
                ? copy.bands.noReal
                : copy.bands.real(formatMoney(band.real))}
            </div>
          </div>
        ))}
      </div>

      <p className="text-[13px] leading-relaxed text-muted">
        {copy.contributed(formatMoney(result.contributed))}
      </p>
    </Section>
  );
}

function Notes({ view }: { view: ProjectionView }) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.projection;
  const unsimulatedTotal = view.unsimulated.reduce(
    (sum, row) => sum.plus(new Decimal(row.value)),
    new Decimal(0),
  );

  return (
    <div className="flex max-w-[80ch] flex-col gap-2 text-[12px] leading-relaxed">
      {view.excluded.length > 0 && (
        <p className="text-negative">
          {copy.excluded(
            view.excluded.map((line) => line.name).join(", "),
            formatPercent(view.coverage, 1),
          )}
        </p>
      )}
      {view.unsimulated.length > 0 && (
        <p className="text-muted">
          {copy.unsimulated(
            view.unsimulated.map((row) => row.name).join(", "),
            formatMoney(unsimulatedTotal.toFixed(2)),
          )}
        </p>
      )}
      {view.unpricedCount > 0 && (
        <p className="text-negative">{copy.unpriced(view.unpricedCount)}</p>
      )}
      {view.result !== null && (
        <p className="text-muted">
          {copy.method.tailNoise(
            view.result.simulations,
            view.result.windowMonths,
          )}
        </p>
      )}
      <p className="text-muted">{copy.hypothesis}</p>
      {view.result !== null && <MethodDialog view={view} />}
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

function offPlanNote(result: ProjectionResult): string {
  const { formatMoney } = useFormat();
  const t = useCopy();
  const copy = t.projection.method;
  switch (offPlanState(result)) {
    case "simulated":
      return copy.twoPots(formatMoney(result.offPlanValue));
    case "all-excluded":
      return copy.allOffPlanExcluded;
    case "none":
      return copy.noOffPlan;
  }
}

function MethodDialog({ view }: { view: ProjectionView }) {
  const { formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.projection.method;
  const result = view.result;
  if (result === null) return null;

  return (
    <NoteLink title={copy.title} className="self-start">
      <ul className="flex flex-col gap-2 text-[14px] leading-relaxed text-body">
        <li>{copy.window(result.windowMonths, view.limitingName)}</li>
        <li>
          {copy.drift(
            formatPercent(result.impliedAnnualReturn, 2),
            view.horizonYears,
          )}
        </li>
        <li>{copy.simulations(result.simulations, result.seed)}</li>
        {view.annualInflation !== null && (
          <li>{copy.inflation(formatPercent(view.annualInflation, 2))}</li>
        )}
        <li>{copy.fixedWeights}</li>
        <li>{offPlanNote(result)}</li>
      </ul>
    </NoteLink>
  );
}
