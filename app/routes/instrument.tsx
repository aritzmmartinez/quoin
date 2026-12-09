import { isRouteErrorResponse, Link } from "react-router";

import type { Route } from "./+types/instrument";

import Decimal from "decimal.js";

import { ErrorBoundary as SharedErrorBoundary } from "~/components/ui/ErrorBoundary";
import { buttonClass } from "~/components/ui/Button";
import { ErrorState } from "~/components/ui/ErrorState";
import { Icon } from "~/components/ui/icons";
import { Explainer } from "~/components/ui/Explainer";
import { UnratedNotice } from "~/components/ui/UnratedNotice";
import { Section, InstrumentStats, MovementsTable } from "~/components";
import { InstrumentChart } from "~/components/instrument/InstrumentChart";
import { InstrumentPageHeader } from "~/components/instrument/InstrumentHeader";
import { buildPriceChartData } from "~/components/instrument/price-chart-data";
import {
  PrismaHoldingsRepository,
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
  PrismaPriceRepository,
} from "~/adapters/persistence";
import { effectiveExposure, Money } from "~/core/domain";
import { historyInBase, pricesInBase } from "~/core/fx";
import {
  computeCostBasisTimeline,
  computeInvestedVsValueSeries,
  computePositions,
  computeReturns,
} from "~/core/projections";
import {
  type Copy,
  copyFromMatches,
  paginate,
  parsePage,
  parsePageSize,
  toMovementRows,
  useCopy,
} from "~/lib";
import { loadRateBook } from "~/lib/rate-book.server";
import { loadResidence } from "~/lib/residence.server";
import { unratedNames } from "~/lib/unrated";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [{ title: t.meta.instrument.title }];
}

export const handle = {
  title: (t: Copy, data: unknown): string =>
    (data as { instrument?: { name?: string } } | undefined)?.instrument
      ?.name ?? t.instrument.viewFallback,
  parent: "/portfolio",
  header: InstrumentPageHeader,
};

export async function loader({ params, request }: Route.LoaderArgs) {
  const id = params.instrumentId;
  const now = new Date();
  const search = new URL(request.url).searchParams;
  const page = parsePage(search);
  const pageSize = parsePageSize(search, request.headers.get("Cookie"));

  const [instrument, events, history, { jurisdiction }, composition] =
    await Promise.all([
      new PrismaInstrumentRepository().get(id),
      new PrismaLedgerRepository().list(),
      new PrismaPriceRepository().historyFor(id),
      loadResidence(),
      new PrismaHoldingsRepository().compositionOf(id),
    ]);
  const { zone } = jurisdiction;
  if (!instrument) throw new Response("Not found", { status: 404 });

  const positions = computePositions(events, jurisdiction).filter(
    (p) => p.instrumentId === id,
  );
  let quantity = new Decimal(0);
  let costBasis = Money.zero();
  for (const p of positions) {
    quantity = quantity.plus(new Decimal(p.quantity));
    costBasis = costBasis.add(Money.fromString(p.costBasis));
  }

  const book = await loadRateBook(history.map((s) => s.currency));
  const { history: baseHistory, unrated: unratedCloses } = historyInBase(
    history,
    book,
    zone,
  );
  const last = history.at(-1);
  const current = pricesInBase(
    new Map(last ? [[id, last]] : []),
    book,
    now,
    zone,
  );
  const latest = current.prices.get(id) ?? null;
  const currentPrice = latest ? latest.price : null;
  const priced = currentPrice !== null && quantity.gt(0);
  const marketValue = priced
    ? Money.fromString(currentPrice).scaleBy(quantity)
    : null;
  const unrealizedPnL = marketValue ? marketValue.subtract(costBasis) : null;

  const returns = computeReturns(events, id, currentPrice, now);

  const priceChartData = buildPriceChartData(
    computeCostBasisTimeline(events, id, jurisdiction),
    [
      ...baseHistory.map((s) => ({
        t: s.asOf.getTime(),
        price: Number(s.price),
      })),
      ...(currentPrice !== null
        ? [{ t: now.getTime(), price: Number(currentPrice) }]
        : []),
    ],
  );

  const ivvData = computeInvestedVsValueSeries(
    events,
    id,
    baseHistory.map((s) => ({ asOf: s.asOf, price: s.price })),
    currentPrice,
    now,
    jurisdiction,
  ).map((pt) => ({
    t: pt.t,
    invested: Number(pt.invested),
    value: Number(pt.value),
  }));

  const { items: movements, info: movementsPage } = paginate(
    toMovementRows(events, [instrument], { instrumentId: id }),
    page,
    pageSize,
  );

  return {
    instrument: {
      id: instrument.id,
      name: instrument.name,
      type: instrument.type,
      exposureKind: instrument.exposureKind ?? null,
      thesis: instrument.thesis,
      quantity: quantity.toFixed(),
      price: latest
        ? { value: latest.price, asOf: latest.asOf.toISOString() }
        : null,
      marketValue: marketValue?.toString() ?? null,
      unrealizedPnL: unrealizedPnL?.toString() ?? null,
    },
    kpis: {
      ...returns,
      openCost: costBasis.toString(),
      ter: instrument.type === "ETF" ? (instrument.ter ?? null) : undefined,
      composition:
        effectiveExposure(instrument).kind === "EQUITY_FUND" ||
        composition.count > 0
          ? composition
          : null,
    },
    priceChartData,
    ivvData,
    movements,
    movementsPage,
    hasSymbol: Boolean(instrument.quoteSymbol),
    unrated: unratedNames(current.unrated, [instrument], [id]),
    unratedCloses,
  };
}

export default function Instrument({ loaderData }: Route.ComponentProps) {
  const t = useCopy();
  const {
    instrument,
    kpis,
    priceChartData,
    ivvData,
    movements,
    movementsPage,
    unrated,
    unratedCloses,
  } = loaderData;
  return (
    <>
      <div className="flex flex-col gap-3 empty:hidden">
        <UnratedNotice unrated={unrated} />
        {unratedCloses > 0 && (
          <Explainer tone="notice">
            {t.fx.unratedCloses(unratedCloses)}
          </Explainer>
        )}
      </div>
      <div className="flex flex-wrap gap-x-12 gap-y-11">
        <InstrumentChart
          price={priceChartData}
          position={ivvData}
          unrated={unratedCloses > 0}
          className="min-w-0 flex-[2_1_620px]"
        />
        <InstrumentStats
          kpis={kpis}
          title={t.instrument.position}
          className="min-w-0 flex-[1_1_300px]"
        />
      </div>
      <Section
        title={t.instrument.movements.title}
        label={t.instrument.movements.title}
        actions={
          <Link
            to={`/movements?instrument=${encodeURIComponent(instrument.id)}`}
            className={buttonClass()}
          >
            {t.instrument.movements.seeAll}
          </Link>
        }
      >
        <MovementsTable
          rows={movements}
          info={movementsPage}
          showInstrument={false}
        />
      </Section>
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const t = useCopy();
  if (!isRouteErrorResponse(error) || error.status !== 404) {
    return <SharedErrorBoundary error={error} />;
  }

  return (
    <ErrorState
      icon={Icon.notFound}
      tone="neutral"
      title={t.instrument.notFound.title}
      body={t.instrument.notFound.body}
    >
      <Link to="/portfolio" className={buttonClass()}>
        {t.instrument.notFound.back}
      </Link>
    </ErrorState>
  );
}
