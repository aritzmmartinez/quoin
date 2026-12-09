import { data, Link, type ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/allocation";

import {
  PrismaHoldingsRepository,
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
  PrismaSecurityIdentityRepository,
  PrismaTargetRepository,
} from "~/adapters/persistence";
import {
  CurrencyPanel,
  SetupChecklist,
  ExposureBars,
  InfoHint,
  OverlapPanel,
  ReadingCard,
  RebalancePanel,
  Section,
  ViewTabs,
} from "~/components";
import {
  BASE_CURRENCY,
  getActiveTarget,
  type WeightedLeaf,
} from "~/core/domain";
import { today } from "~/core/calendar";
import {
  computeAllFundOverlaps,
  computeAllocation,
  computeCurrencyExposure,
  computeExposures,
  computeMarketValues,
  computePositions,
  summarizeExposures,
} from "~/core/projections";
import {
  type AllocationView,
  type AssetGroup,
  assetGroupOf,
  buildRebalanceBase,
  CONTRIBUTION_PARAM,
  DRIFT_THRESHOLD_PARAM,
  onlyParamsChange,
  type Copy,
  copyFromMatches,
  currencyByLeaf,
  heldValuesByInstrument,
  intlTag,
  isCashLine,
  lookThrough,
  parseAllocationView,
  parseIncludeSold,
  parseLocale,
  parseOverlapMode,
  parseThreshold,
  readingFor,
  fundsStep,
  pricesStep,
  type SetupStep,
  setupPending,
  targetStep,
  tradesStep,
  tailOf,
  toExposureRows,
  useCopy,
  useFormat,
} from "~/lib";
import { UnratedNotice } from "~/components/ui/UnratedNotice";
import { ChartLegend } from "~/components/charts/ChartLegend";
import { loadValuation } from "~/lib/rate-book.server";
import { loadResidence } from "~/lib/residence.server";
import { createServerTiming } from "~/lib/server-timing";
import { openInstrumentIds, unratedNames } from "~/lib/unrated";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.allocation.title },
    { name: "description", content: t.meta.allocation.description },
  ];
}

function AllocationActions({ data }: { data: unknown }) {
  const view = (data as { view?: AllocationView } | undefined)?.view;
  return view ? <ViewTabs value={view} /> : null;
}

export const handle = {
  title: (t: Copy) => t.nav.allocation,
  actions: AllocationActions,
};

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (
    onlyParamsChange({ currentUrl, nextUrl, formMethod }, [
      CONTRIBUTION_PARAM,
      DRIFT_THRESHOLD_PARAM,
    ])
  ) {
    return false;
  }
  return defaultShouldRevalidate;
}

export async function loader({ request }: Route.LoaderArgs) {
  const { jurisdiction, calendarZone } = await loadResidence();
  const params = new URL(request.url).searchParams;
  const view = parseAllocationView(params);
  const threshold = parseThreshold(request.headers.get("Cookie"));
  const overlapMode = parseOverlapMode(params);
  const includeSold = parseIncludeSold(params);

  const timing = createServerTiming();
  // One after another, not Promise.all: better-sqlite3 is synchronous on a
  // single connection, so the reads never overlapped anyway, and awaited in
  // parallel each step's time would include the steps queued before it.
  const events = await timing.time("db-ledger", () =>
    new PrismaLedgerRepository().list(),
  );
  const instruments = await timing.time("db-instruments", () =>
    new PrismaInstrumentRepository().list(),
  );
  const valuation = await timing.time("db-prices-latest", () =>
    loadValuation(calendarZone),
  );
  const holdings = await timing.time("db-holdings", () =>
    new PrismaHoldingsRepository().all(),
  );
  const identities = await timing.time("db-identities", () =>
    new PrismaSecurityIdentityRepository().all(),
  );
  const targets = await timing.time("db-targets", () =>
    new PrismaTargetRepository().list(),
  );

  const positions = timing.time("positions", () =>
    computePositions(events, jurisdiction),
  );
  const marketValues = timing.time("valuation", () =>
    computeMarketValues(positions, valuation.prices, BASE_CURRENCY),
  );

  const resolutions = timing.time("look-through", () =>
    lookThrough(instruments, holdings, identities.values()),
  );

  const exposures = timing.time("exposures", () =>
    computeExposures(
      positions,
      marketValues,
      resolutions,
      new Map(instruments.map((i) => [i.id, i.name])),
    ),
  );
  const summary = timing.time("summarize", () => summarizeExposures(exposures));
  const rows = timing.time("rows", () =>
    toExposureRows(exposures, summary.total),
  );
  const tail = timing.time("tail", () => tailOf(exposures, summary.total));
  const reading = timing.time("reading", () =>
    readingFor(rows, summary.resolvedLeafCount, threshold),
  );

  const target = getActiveTarget(targets, today(calendarZone, new Date()));

  const hedged = new Set(
    instruments.filter((i) => i.hedgedToBase).map((i) => i.id),
  );

  const withHoldings = instruments.filter(
    (instrument) => (holdings.get(instrument.id) ?? []).length > 0,
  );
  const held = heldValuesByInstrument(positions, marketValues);
  const heldIds = includeSold ? null : new Set(held.keys());
  const overlapInstruments =
    heldIds === null
      ? withHoldings
      : withHoldings.filter((instrument) => heldIds.has(instrument.id));
  const overlapFunds = new Map<string, WeightedLeaf[]>(
    overlapInstruments.map((instrument) => [
      instrument.id,
      resolutions.get(instrument.id) ?? [],
    ]),
  );

  const overlap =
    view !== "overlap"
      ? null
      : {
          mode: overlapMode,
          includeSold,
          funds: overlapInstruments.map(({ id, name }) => ({ id, name })),
          pairs: timing.time("overlap", () =>
            computeAllFundOverlaps(overlapFunds, isCashLine),
          ),
        };
  const currency =
    view !== "currency"
      ? null
      : timing.time("currency", () =>
          computeCurrencyExposure({
            exposures,
            currencyByLeaf: currencyByLeaf(identities),
            hedgedInstruments: hedged,
            base: BASE_CURRENCY,
          }),
        );

  const rebalance =
    view !== "rebalance" || target === null
      ? null
      : timing.time("rebalance", () =>
          buildRebalanceBase(target, positions, marketValues, instruments),
        );

  const trades = tradesStep(events.length > 0);
  const priced = pricesStep(
    [...held.values()].some((value) => !value.unpriced),
  );
  const setup: SetupStep[] =
    view === "overlap"
      ? [trades, fundsStep(withHoldings.length)]
      : view === "rebalance"
        ? [trades, priced, targetStep(target !== null)]
        : [trades, priced];

  return data(
    {
      setup,
      overlap,
      currency,
      hedgedCount: hedged.size,
      rows,
      tail,
      reading,
      summary,
      byType:
        view === "exposure"
          ? computeAllocation(
              positions,
              marketValues,
              new Map(instruments.map((i) => [i.id, assetGroupOf(i)])),
            )
          : [],
      threshold,
      view,
      hasTarget: target !== null,
      rebalance,
      unrated: unratedNames(
        valuation.unrated,
        instruments,
        openInstrumentIds(positions),
        intlTag(parseLocale(request.headers.get("Cookie"))),
      ),
    },
    { headers: timing.headers() },
  );
}

export default function Allocation({ loaderData }: Route.ComponentProps) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  const {
    setup,
    rows,
    tail,
    reading,
    summary,
    byType,
    threshold,
    view,
    rebalance,
    hasTarget,
    currency,
    hedgedCount,
    overlap,
    unrated,
  } = loaderData;
  const copy = t.allocation;

  const unresolvedShare =
    Number(summary.total) === 0
      ? "0"
      : String(Number(summary.unresolved) / Number(summary.total));

  const covered = Math.min(Math.max(1 - Number(unresolvedShare), 0), 1);

  if (setupPending(setup)) {
    const screen = t.setup.screens[view];
    return (
      <>
        <UnratedNotice unrated={unrated} />
        <SetupChecklist title={screen.title} body={screen.body} steps={setup} />
      </>
    );
  }

  if (view === "currency" && currency !== null) {
    return (
      <>
        <UnratedNotice unrated={unrated} />
        <CurrencyPanel exposure={currency} hedgedCount={hedgedCount} />
      </>
    );
  }

  if (view === "overlap" && overlap !== null) {
    return (
      <>
        <UnratedNotice unrated={unrated} />
        <OverlapPanel
          funds={overlap.funds}
          pairs={overlap.pairs}
          mode={overlap.mode}
          includeSold={overlap.includeSold}
        />
      </>
    );
  }

  if (view === "rebalance") {
    return (
      <>
        <UnratedNotice unrated={unrated} />
        <RebalancePanel base={rebalance} hasTarget={hasTarget} />
      </>
    );
  }

  return (
    <>
      <UnratedNotice unrated={unrated} />
      <ReadingCard reading={reading} threshold={threshold} />
      <div className="flex flex-wrap gap-x-12 gap-y-11">
        <Section
          title={copy.title}
          label={copy.title}
          className="min-w-0 flex-[2_1_620px]"
        >
          <p className="text-[13px] leading-relaxed text-muted">{copy.intro}</p>
          <ChartLegend
            items={[
              {
                label: copy.legend.direct,
                mark: "swatch",
                color: "var(--color-dn-1)",
              },
              {
                label: copy.legend.via,
                mark: "swatch",
                color: "var(--color-dn-4)",
                hatched: true,
              },
              {
                label: copy.legend.threshold(formatPercent(threshold, 0)),
                mark: "tick",
                color: "var(--color-muted)",
              },
            ]}
          />
          <ExposureBars rows={rows} threshold={threshold} />
          <Link
            to="/settings"
            className="w-fit text-[13px] text-muted underline decoration-dotted underline-offset-4 transition-colors hover:text-text"
          >
            {copy.thresholdEdit}
          </Link>
        </Section>

        <Section
          title={copy.coverage.title}
          label={copy.coverage.title}
          className="min-w-0 flex-[1_1_300px]"
        >
          <div className="flex items-center gap-6">
            <CoverageRing
              share={covered}
              label={copy.coverage.share(formatPercent(String(covered), 0))}
              text={formatPercent(String(covered), 0)}
            />
            <div className="flex flex-col gap-1.5 text-[13px]">
              <span>
                <span className="font-mono">{formatMoney(summary.total)}</span>{" "}
                <span className="text-muted">{copy.stats.total}</span>
              </span>
              <span>
                <span className="font-mono">
                  {formatMoney(summary.unresolved)}
                </span>{" "}
                <span className="text-muted">{copy.coverage.unresolved}</span>
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-border-subtle pt-4">
            <Line
              label={copy.stats.leaves}
              value={String(summary.resolvedLeafCount)}
            />
            <Line
              label={copy.stats.unresolved}
              value={`${formatPercent(unresolvedShare, 1)} · ${formatMoney(summary.unresolved)}`}
            />
            {tail.count > 0 && (
              <Line
                label={copy.stats.tail(tail.count)}
                value={`${formatPercent(tail.weight ?? "0", 1)} · ${formatMoney(tail.value)}`}
              />
            )}
          </div>
          {Number(summary.unresolved) < 0 && (
            <p className="text-[12px] leading-relaxed text-muted">
              {copy.stats.negativeUnresolved}
            </p>
          )}
          {byType.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-border-subtle pt-4">
              <span className="flex items-center gap-1.5 text-[14px] text-text">
                {copy.byType.title}
                <InfoHint
                  size={18}
                  name={copy.byType.title}
                  label={copy.byType.hint}
                />
              </span>
              {byType.map((slice) => (
                <Line
                  key={slice.category}
                  label={t.portfolio.groups[slice.category as AssetGroup]}
                  value={formatPercent(slice.weight, 1)}
                />
              ))}
            </div>
          )}
        </Section>
      </div>
    </>
  );
}

function CoverageRing({
  share,
  label,
  text,
}: {
  share: number;
  label: string;
  text: string;
}) {
  const circumference = 2 * Math.PI * 50;
  return (
    <svg
      width="110"
      height="110"
      viewBox="0 0 120 120"
      role="img"
      aria-label={label}
      className="shrink-0"
    >
      <circle
        cx="60"
        cy="60"
        r="50"
        fill="none"
        strokeWidth="12"
        className="stroke-border-subtle"
      />
      <circle
        cx="60"
        cy="60"
        r="50"
        fill="none"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={`${share * circumference} ${circumference}`}
        transform="rotate(-90 60 60)"
        className="stroke-dn-1"
      />
      <text
        x="60"
        y="66"
        textAnchor="middle"
        className="fill-text font-mono text-[20px]"
      >
        {text}
      </text>
    </svg>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-[13px]">
      <span className="text-muted">{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
