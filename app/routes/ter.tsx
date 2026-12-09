import type { Route } from "./+types/ter";

import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
} from "~/adapters/persistence";
import {
  EmptyState,
  Icon,
  InfoHint,
  MeterBar,
  Section,
  StatTile,
  TABLE_HEAD,
  TABLE_NUM,
  TABLE_ROW,
  TABLE_SCROLL,
} from "~/components";
import { BASE_CURRENCY } from "~/core/domain";
import {
  computeMarketValues,
  computePositions,
  computeProjection,
  computeWeightedTer,
  projectionWindow,
  type TerLine,
} from "~/core/projections";
import {
  type Copy,
  DASH,
  copyFromMatches,
  intlTag,
  heldValuesByInstrument,
  MIN_WINDOW_MONTHS,
  namesOf,
  parseHorizonYears,
  parseLocale,
  toTerRows,
  useCopy,
  useFormat,
} from "~/lib";
import { UnratedNotice } from "~/components/ui/UnratedNotice";
import { loadProjectionContext } from "~/lib/projection.server";
import { loadValuation } from "~/lib/rate-book.server";
import { loadResidence } from "~/lib/residence.server";
import { openInstrumentIds, unratedNames } from "~/lib/unrated";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.ter.title },
    { name: "description", content: t.meta.ter.description },
  ];
}

export const handle = { title: (t: Copy) => t.ter.title, parent: "/" };

type Unavailable = "no-target" | "no-history" | "no-window" | "thin-window";

export async function loader({ request }: Route.LoaderArgs) {
  const { jurisdiction, calendarZone } = await loadResidence();
  const horizonYears = parseHorizonYears(new URL(request.url).searchParams);
  const locale = parseLocale(request.headers.get("Cookie"));

  const [events, instruments, valuation] = await Promise.all([
    new PrismaLedgerRepository().list(),
    new PrismaInstrumentRepository().list(),
    loadValuation(calendarZone),
  ]);

  const positions = computePositions(events, jurisdiction);
  const marketValues = computeMarketValues(
    positions,
    valuation.prices,
    BASE_CURRENCY,
  );
  const byId = new Map(instruments.map((i) => [i.id, i]));

  const lines: TerLine[] = [
    ...heldValuesByInstrument(positions, marketValues),
  ].map(([instrumentId, held]) => ({
    instrumentId,
    value: held.value.toFixed(2),
    ter: byId.get(instrumentId)?.ter ?? null,
  }));

  const weighted = computeWeightedTer(lines);

  const empty = {
    horizonYears,
    weighted,
    rows: toTerRows(lines, instruments, intlTag(locale)),
    unknown: namesOf(weighted.unknownInstrumentIds, instruments),
    unrated: unratedNames(
      valuation.unrated,
      instruments,
      openInstrumentIds(positions),
      intlTag(locale),
    ),
    projected: null,
    contribution: "0.00",
    unavailable: null as Unavailable | null,
    limitingName: "",
    windowMonths: 0,
  };

  const { plan } = await loadProjectionContext();
  if (plan === null) return { ...empty, unavailable: "no-target" as const };
  if (plan.source.lines.length === 0) {
    return { ...empty, unavailable: "no-history" as const };
  }

  const window = projectionWindow(plan.source.lines);
  const located = {
    ...empty,
    contribution: plan.defaultContribution,
    windowMonths: window.windowMonths,
    limitingName: plan.nameOf(window.limitingInstrumentId),
  };
  if (window.windowMonths === 0) {
    return { ...located, unavailable: "no-window" as const };
  }
  if (window.windowMonths < MIN_WINDOW_MONTHS) {
    return { ...located, unavailable: "thin-window" as const };
  }

  const result = computeProjection({
    ...plan.input,
    horizonMonths: horizonYears * 12,
    monthlyContribution: plan.defaultContribution,
    terCost: true,
  });

  return { ...located, projected: result.terCost };
}

const GRID =
  "grid-cols-[minmax(180px,2fr)_120px_88px_minmax(120px,180px)_120px]";

export default function Ter({ loaderData }: Route.ComponentProps) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.ter;
  const {
    horizonYears,
    weighted,
    rows,
    unknown,
    unrated,
    projected,
    contribution,
    unavailable,
    limitingName,
    windowMonths,
  } = loaderData;

  if (rows.length === 0 || weighted.coveredValue === "0") {
    return (
      <EmptyState
        icon={Icon.ter}
        title={copy.none.title}
        body={copy.none.body}
      />
    );
  }

  return (
    <>
      <section className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
        <span>
          <span className="font-mono text-text">
            {formatMoney(weighted.coveredValue)}
          </span>{" "}
          {copy.coverageOf}{" "}
          <span className="font-mono">{formatMoney(weighted.totalValue)}</span>{" "}
          {copy.coverageSuffix}
        </span>
        <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[12px] leading-none">
          {formatPercent(weighted.coverage)}
        </span>
        <InfoHint name={copy.about} label={copy.intro} />
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-x-10 gap-y-8">
        <StatTile
          tone="raised"
          size="lg"
          label={copy.weighted.label}
          sub={copy.weighted.sub(formatPercent(weighted.coverage))}
          value={formatPercent(weighted.weightedTer, 2)}
        />
        <StatTile
          tone="raised"
          size="lg"
          label={copy.annual.label}
          sub={copy.annual.sub}
          value={formatMoney(weighted.annualCost)}
        />
      </div>

      <div className="flex flex-col gap-3 empty:hidden">
        {unknown.length > 0 && (
          <p className="text-[13px] leading-relaxed text-muted">
            {copy.unknown(unknown.join(", "))}
          </p>
        )}
        <UnratedNotice unrated={unrated} />
      </div>

      <Section
        label={copy.projected.title(horizonYears)}
        title={
          <span className="flex items-center gap-1.5">
            {copy.projected.title(horizonYears)}
            <InfoHint
              size={18}
              name={copy.projected.noteTitle}
              label={copy.projected.note}
            />
          </span>
        }
      >
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] leading-relaxed text-muted">
            {copy.projected.horizonPre(horizonYears)}{" "}
            <span className="font-mono">{formatMoney(contribution)}</span>{" "}
            {copy.projected.horizonPost}
          </p>
        </div>

        {projected === null ? (
          <p className="text-[13px] text-muted">
            {unavailable === "thin-window"
              ? copy.unavailable["thin-window"](windowMonths, limitingName)
              : unavailable === "no-window" || unavailable === "no-history"
                ? copy.unavailable["no-window"]
                : copy.unavailable["no-target"]}
          </p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-x-10 gap-y-6">
            <StatTile
              subClass="font-mono"
              label={copy.projected.p10.label}
              sub={copy.projected.p10.sub}
              value={formatMoney(projected.p10)}
            />
            <StatTile
              subClass="font-mono"
              label={copy.projected.p50.label}
              sub={copy.projected.p50.sub}
              value={formatMoney(projected.p50)}
            />
            <StatTile
              subClass="font-mono"
              label={copy.projected.p90.label}
              sub={copy.projected.p90.sub}
              value={formatMoney(projected.p90)}
            />
          </div>
        )}
      </Section>

      <Section
        title={copy.table.title}
        label={copy.table.title}
        actions={
          <span className="text-[12px] text-muted">{copy.table.only}</span>
        }
      >
        <div className={TABLE_SCROLL}>
          <div className="min-w-[784px]">
            <div className={`${TABLE_HEAD} ${GRID}`}>
              <span>{copy.table.instrument}</span>
              <span className="text-right">{copy.table.value}</span>
              <span className="text-right">{copy.table.ter}</span>
              <span className="text-right">{copy.table.costShare}</span>
              <span className="text-right">{copy.table.annualCost}</span>
            </div>
            <ul>
              {rows.map((row) => (
                <li key={row.instrumentId} className={`${TABLE_ROW} ${GRID}`}>
                  <span className="truncate text-text">{row.name}</span>
                  <span className={`${TABLE_NUM}`}>
                    {formatMoney(row.value)}
                  </span>
                  <span className={`${TABLE_NUM} text-body`}>
                    {row.ter === null ? DASH : formatPercent(row.ter, 2)}
                  </span>
                  <span className="flex items-center justify-end gap-3">
                    {row.costShare === null ? (
                      <span className={`${TABLE_NUM} text-muted`}>{DASH}</span>
                    ) : (
                      <>
                        <MeterBar
                          className="hidden h-1.5 w-16 sm:block"
                          segments={[
                            {
                              width: Number(row.costShare) * 100,
                              color: "var(--color-dn-1)",
                            },
                          ]}
                        />
                        <span className={`${TABLE_NUM} w-12 text-body`}>
                          {formatPercent(row.costShare, 0)}
                        </span>
                      </>
                    )}
                  </span>
                  <span className={`${TABLE_NUM}`}>
                    {row.annualCost === null ? (
                      <span className="text-muted">{copy.table.unknown}</span>
                    ) : (
                      formatMoney(row.annualCost)
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>
    </>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
