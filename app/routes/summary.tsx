import { data } from "react-router";

import type { Route } from "./+types/summary";

import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
  PrismaPairedDeviceRepository,
  PrismaPriceRepository,
} from "~/adapters/persistence";
import {
  AllocationCard,
  BasisNotice,
  Explainer,
  IngestModal,
  PortfolioEmpty,
  SetupChecklist,
  SummaryHero,
  SummaryStats,
  TopPositionsCard,
  type AllocationRow,
  type TopPositionRow,
} from "~/components";
import { PortfolioValueChart } from "~/components/summary/PortfolioValueChart";
import { PricesPill } from "~/components/summary/PricesPill";
import { RealizedYearCard } from "~/components/summary/RealizedYearCard";
import { SummaryViews } from "~/components/summary/SummaryViews";
import {
  computeAllocation,
  computeInvestedVsValueSeries,
  computeMarketValues,
  computePortfolioInvestedVsValueSeries,
  computePortfolioReturns,
  computePortfolioSummary,
  computePositions,
  computeTopPositions,
  computeWeightedTer,
  unpricedOpenIds,
  withoutInstruments,
} from "~/core/projections";
import {
  allocationCategories,
  buildTaxYearView,
  computeHeroChange,
  type Copy,
  DASH,
  type Format,
  copyFor,
  copyFromMatches,
  exposureKindLabel,
  filterByRange,
  heldValuesByInstrument,
  intlTag,
  namesOf,
  parseBenchmark,
  parseLocale,
  parseRange,
  pricesStep,
  tradesStep,
  useCopy,
} from "~/lib";

import { UnratedNotice } from "~/components/ui/UnratedNotice";
import { BASE_CURRENCY, type Revalue } from "~/core/domain";
import { fiscalYearOf, today } from "~/core/calendar";
import { historyInBase, unconvertibleInstrumentIds } from "~/core/fx";
import { pricesStatus } from "~/lib/external-data";
import { firstEventByInstrument } from "~/lib/history-start";
import { lastPhoneSync } from "~/lib/sync-devices";
import { loadOpportunityCost } from "~/lib/opportunity-cost.server";
import { loadValuation } from "~/lib/rate-book.server";
import { openInstrumentIds, unratedNames } from "~/lib/unrated";
import { resolveRealView } from "~/lib/real.server";
import { loadResidence } from "~/lib/residence.server";
import { createServerTiming } from "~/lib/server-timing";

const TOP_POSITIONS = 5;

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.summary.title },
    { name: "description", content: t.meta.summary.description },
  ];
}

type SummaryData = Awaited<ReturnType<typeof loader>>["data"];

function SummaryActions({ data }: { data: unknown }) {
  const loaded = data as SummaryData | undefined;
  if (!loaded?.hasPositions) return null;
  return (
    <>
      {loaded.status.pricesDay !== null && (
        <PricesPill day={loaded.status.pricesDay} today={loaded.status.today} />
      )}
      <IngestModal variant="primary" size="md" />
    </>
  );
}

export const handle = {
  title: (t: Copy) => t.summary.title,
  subtitle: (t: Copy, data: unknown, f: Format) => {
    const status = (data as SummaryData | undefined)?.status;
    if (!status) return null;
    return [
      status.phoneSync === null
        ? null
        : t.summary.status.phoneSynced(f.formatRelativeTime(status.phoneSync)),
      t.labels.residenceInline[status.residence],
    ]
      .filter((part) => part !== null)
      .join(" · ");
  },
  basis: true,
  actions: SummaryActions,
};

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

export async function loader({ request }: Route.LoaderArgs) {
  const range = parseRange(new URL(request.url).searchParams);
  const locale = parseLocale(request.headers.get("Cookie"));
  const t = copyFor(locale);
  const priceRepository = new PrismaPriceRepository();
  const timing = createServerTiming();

  const { jurisdiction, residence } = await timing.time("db-settings", () =>
    loadResidence(),
  );
  const { zone } = jurisdiction;
  const events = await timing.time("db-ledger", () =>
    new PrismaLedgerRepository().list(),
  );
  const instruments = await timing.time("db-instruments", () =>
    new PrismaInstrumentRepository().list(),
  );
  const now = new Date();
  const valuation = await timing.time("db-prices-latest", () =>
    loadValuation(zone, now),
  );
  const { prices } = valuation;
  const phoneSync = lastPhoneSync(
    await new PrismaPairedDeviceRepository().list(),
  );

  const real = await timing.time("real-view", () =>
    resolveRealView(request, events, zone),
  );
  const positions = timing.time("positions", () =>
    computePositions(events, jurisdiction, real.revalue),
  );
  const marketValues = timing.time("valuation", () =>
    computeMarketValues(positions, prices, BASE_CURRENCY),
  );
  const summary = computePortfolioSummary(positions, marketValues);

  const instrumentsById = new Map(instruments.map((i) => [i.id, i]));
  const allocation: AllocationRow[] = computeAllocation(
    positions,
    marketValues,
    allocationCategories(instruments),
  ).map((slice) => ({
    ...slice,
    label: exposureKindLabel(t, slice.category),
  }));

  const top: TopPositionRow[] = computeTopPositions(
    positions,
    marketValues,
    TOP_POSITIONS,
  ).map((row) => ({
    instrumentId: row.instrumentId,
    name: instrumentsById.get(row.instrumentId)?.name ?? row.instrumentId,
    type: instrumentsById.get(row.instrumentId)?.type ?? "ETF",
    exposureKind: instrumentsById.get(row.instrumentId)?.exposureKind ?? null,
    thesis: instrumentsById.get(row.instrumentId)?.thesis ?? null,
    marketValue: row.marketValue,
    weight: row.weight,
    unrealizedPnLPct: row.unrealizedPnLPct,
  }));

  const unpriced = unpricedOpenIds(positions, marketValues);
  const included = withoutInstruments(events, unpriced);
  const heldIds = [...new Set(positions.map((p) => p.instrumentId))].filter(
    (id) => !unpriced.has(id),
  );
  const firstEvents = firstEventByInstrument(events);
  const histories = await timing.time("db-history", () =>
    Promise.all(
      heldIds.map((id) => priceRepository.historyFor(id, firstEvents.get(id))),
    ),
  );

  const marks = histories.map((history) =>
    historyInBase(history, valuation.book, zone).history.map((snapshot) => ({
      asOf: snapshot.asOf,
      price: snapshot.price,
    })),
  );
  const buildSeries = (revalue?: Revalue) =>
    computePortfolioInvestedVsValueSeries(
      heldIds.map((id, index) =>
        computeInvestedVsValueSeries(
          included,
          id,
          marks[index] ?? [],
          prices.get(id)?.price ?? null,
          now,
          jurisdiction,
          revalue,
        ),
      ),
    );

  const portfolioSeries = timing.time("series", () =>
    buildSeries(real.revalue),
  );
  const series = filterByRange(portfolioSeries, range, now);

  const nominalSeries = real.revalue
    ? timing.time("series-nominal", () => buildSeries())
    : portfolioSeries;
  const returns = timing.time("returns", () =>
    computePortfolioReturns(included, nominalSeries),
  );

  const opportunity = await timing.time("opportunity", () =>
    loadOpportunityCost(
      events,
      instruments,
      valuation,
      parseBenchmark(request.headers.get("Cookie")),
      zone,
      now,
    ),
  );

  const ter = computeWeightedTer(
    [...heldValuesByInstrument(positions, marketValues)].map(
      ([instrumentId, held]) => ({
        instrumentId,
        value: held.value.toFixed(2),
        ter: instrumentsById.get(instrumentId)?.ter ?? null,
      }),
    ),
  );

  const open = new Set(openInstrumentIds(positions));
  const pricesDay =
    pricesStatus({
      relevant: instruments.filter((i) => i.quoteSymbol && open.has(i.id)),
      latest: valuation.latest,
      checked: new Map(),
      zone,
    }).until?.value ?? null;

  return data(
    {
      status: { phoneSync, pricesDay, today: today(zone, now), residence },
      summary,
      hasPositions: summary.pricedCount > 0 || summary.unpricedCount > 0,
      taxYear: timing.time("tax-year", () => {
        const view = buildTaxYearView(
          events,
          instruments,
          fiscalYearOf(now, zone),
          jurisdiction,
          today(zone, now),
        );
        return {
          year: view.year,
          residence,
          empty: view.sales.length === 0 && view.savingsIncome.count === 0,
          savingsBase: view.savingsBase,
          gains: view.netSavingsBase,
          income: view.savingsIncome.finalNet,
          quota: view.quota,
        };
      }),
      returns: returns.period,
      ter:
        ter.coveredValue === "0"
          ? null
          : { weightedTer: ter.weightedTer, annualCost: ter.annualCost },
      opportunity: opportunity.ok
        ? {
            difference: opportunity.result.difference,
            symbol: opportunity.symbol,
          }
        : null,
      allocation,
      top,
      range,
      noRate: namesOf(unconvertibleInstrumentIds(events), instruments),
      unrated: unratedNames(
        valuation.unrated,
        instruments,
        openInstrumentIds(positions),
        intlTag(locale),
      ),
      real: {
        basis: real.basis,
        active: real.active,
        reference: real.reference,
        missing: real.missing,
        hasIndex: real.hasIndex,
        syncedAt: real.syncedAt,
        checkStale: real.checkStale,
      },
      change: computeHeroChange(range, series, summary),
      series: series.map((point) => ({
        t: point.t,
        invested: Number(point.invested),
        value: Number(point.value),
      })),
    },
    { headers: timing.headers() },
  );
}

export default function Summary({ loaderData }: Route.ComponentProps) {
  const {
    summary,
    hasPositions,
    taxYear,
    returns,
    opportunity,
    ter,
    allocation,
    top,
    range,
    change,
    series,
    real,
    noRate,
    unrated,
  } = loaderData;
  const t = useCopy();

  if (!hasPositions) {
    return <PortfolioEmpty />;
  }

  if (summary.pricedCount === 0) {
    return (
      <>
        <section className="flex flex-col gap-3">
          <span className="text-[13px] text-muted">{t.summary.hero.label}</span>
          <span className="font-mono text-[56px] font-extralight leading-none text-muted">
            {DASH}
          </span>
        </section>
        <SetupChecklist
          title={t.setup.screens.summary.title}
          body={t.setup.screens.summary.body}
          steps={[tradesStep(true), pricesStep(false)]}
        />
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3 empty:hidden">
        <BasisNotice {...real} />
        {noRate.length > 0 && (
          <Explainer tone="notice">{t.common.noRateExcluded(noRate)}</Explainer>
        )}
        <UnratedNotice unrated={unrated} />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-6">
        <SummaryHero
          totalValue={summary.totalValue}
          changeAbs={change.abs}
          changePct={change.pct}
          range={range}
          unpricedCount={summary.unpricedCount}
          unpricedCost={summary.unpricedCost}
          hasPositions={summary.pricedCount > 0}
        />
        <SummaryStats
          openCost={summary.openCost}
          period={returns}
          pricedCount={summary.pricedCount}
          openCount={summary.pricedCount + summary.unpricedCount}
          realBasis={real.active}
        />
      </div>

      <SummaryViews
        realized={taxYear.savingsBase}
        opportunity={opportunity}
        ter={ter}
      />

      <div className="flex flex-wrap gap-x-12 gap-y-11">
        <PortfolioValueChart
          data={series}
          unpricedCount={summary.unpricedCount}
          className="min-w-0 flex-[2_1_620px]"
        />
        <AllocationCard
          rows={allocation}
          className="min-w-0 flex-[1_1_300px]"
        />
        <TopPositionsCard
          rows={top}
          count={summary.pricedCount + summary.unpricedCount}
          className="min-w-0 flex-[2_1_620px]"
        />
        <RealizedYearCard {...taxYear} className="min-w-0 flex-[1_1_300px]" />
      </div>
    </>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
