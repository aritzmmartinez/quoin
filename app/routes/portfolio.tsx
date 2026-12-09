import Decimal from "decimal.js";
import {
  type ShouldRevalidateFunctionArgs,
  useNavigation,
  useSearchParams,
} from "react-router";

import type { Route } from "./+types/portfolio";

import {
  Explainer,
  IngestModal,
  PortfolioEmpty,
  PortfolioTable,
  PortfolioViewBar,
  Section,
  StatTile,
  SyncPricesButton,
  signClass,
} from "~/components";
import { UnratedNotice } from "~/components/ui/UnratedNotice";
import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
} from "~/adapters/persistence";
import { BASE_CURRENCY } from "~/core/domain";
import { unconvertibleInstrumentIds } from "~/core/fx";
import {
  computeMarketValues,
  computePortfolioSummary,
  computePositions,
  computeTradeMeta,
} from "~/core/projections";
import {
  type Copy,
  copyFor,
  type Format,
  copyFromMatches,
  DASH,
  intlTag,
  namesOf,
  CATEGORY_PARAM,
  filterPortfolioRows,
  GROUP_PARAM,
  onlyParamsChange,
  parseLocale,
  parsePortfolioView,
  parseSort,
  PORTFOLIO_QUERY_PARAM,
  sortPortfolioRows,
  splitUnmapped,
  toPortfolioRows,
  toSyncTargets,
  totalInvested,
  totalMarketValue,
  totalUnrealizedPnL,
  useCopy,
  useFormat,
} from "~/lib";
import { loadValuation } from "~/lib/rate-book.server";
import { loadResidence } from "~/lib/residence.server";
import { unratedNames } from "~/lib/unrated";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.portfolio.title },
    { name: "description", content: t.meta.portfolio.description },
  ];
}

type PortfolioData = Awaited<ReturnType<typeof loader>>;

function PortfolioActions({ data }: { data: unknown }) {
  const { rows, syncTargets, unmapped } = data as PortfolioData;
  if (rows.length === 0) return null;
  return (
    <>
      <SyncPricesButton targets={syncTargets} unmapped={unmapped} />
      <IngestModal variant="primary" size="md" />
    </>
  );
}

export const handle = {
  title: (t: Copy) => t.portfolio.title,
  subtitle: (t: Copy, data: unknown, f: Format) => {
    const { rows, invested, updatedAt } = data as PortfolioData;
    if (rows.length === 0) return null;
    const summary = t.portfolio.summary(rows.length, f.formatMoney(invested));
    return updatedAt
      ? `${summary} · ${t.portfolio.updatedAt(f.formatRelativeTime(updatedAt))}`
      : summary;
  },
  actions: PortfolioActions,
};

export async function loader({ request }: Route.LoaderArgs) {
  const { jurisdiction, calendarZone } = await loadResidence();
  const sort = parseSort(new URL(request.url).searchParams);
  const locale = parseLocale(request.headers.get("Cookie"));

  const [events, instruments, valuation] = await Promise.all([
    new PrismaLedgerRepository().list(),
    new PrismaInstrumentRepository().list(),
    loadValuation(calendarZone),
  ]);
  const { latest: prices } = valuation;

  const positions = computePositions(events, jurisdiction);
  const tradeMeta = computeTradeMeta(events);
  const marketValues = computeMarketValues(
    positions,
    valuation.prices,
    BASE_CURRENCY,
  );

  const rows = sortPortfolioRows(
    toPortfolioRows(
      positions,
      instruments,
      tradeMeta,
      marketValues,
      valuation.prices,
    ),
    sort,
    copyFor(locale).labels,
    locale,
  );

  let updatedAt: string | null = null;
  for (const row of rows) {
    const snapshot = prices.get(row.instrumentId);
    if (snapshot && (!updatedAt || snapshot.asOf.toISOString() > updatedAt)) {
      updatedAt = snapshot.asOf.toISOString();
    }
  }

  const { targets, unmapped } = toSyncTargets(instruments);
  const openIds = new Set(
    positions
      .filter((p) => new Decimal(p.quantity).gt(0))
      .map((p) => p.instrumentId),
  );

  return {
    rows,
    sort,
    syncTargets: targets.map(({ id, name }) => ({ id, name })),
    unmapped: splitUnmapped(unmapped, openIds),
    invested: totalInvested(rows),
    value: totalMarketValue(rows),
    unrealized: totalUnrealizedPnL(rows),
    returnPct: computePortfolioSummary(positions, marketValues).returnPct,
    updatedAt,
    noRate: namesOf(unconvertibleInstrumentIds(events), instruments),
    unrated: unratedNames(
      valuation.unrated,
      instruments,
      openIds,
      intlTag(locale),
    ),
  };
}

export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (
    onlyParamsChange({ currentUrl, nextUrl, formMethod }, [
      GROUP_PARAM,
      CATEGORY_PARAM,
      PORTFOLIO_QUERY_PARAM,
    ])
  )
    return false;
  return defaultShouldRevalidate;
}

export default function Portfolio({ loaderData }: Route.ComponentProps) {
  const { formatMoney, formatSignedMoney, formatPercent } = useFormat();
  const t = useCopy();
  const {
    rows,
    sort,
    invested,
    value,
    unrealized,
    returnPct,
    updatedAt,
    noRate,
    unrated,
  } = loaderData;
  const navigation = useNavigation();
  const busy = navigation.state === "loading";
  const [params] = useSearchParams();
  const view = parsePortfolioView(params);

  if (rows.length === 0) return <PortfolioEmpty />;

  const shown = filterPortfolioRows(rows, view);

  return (
    <>
      <div className="flex flex-col gap-3 empty:hidden">
        {noRate.length > 0 && (
          <Explainer tone="notice">{t.common.noRateExcluded(noRate)}</Explainer>
        )}
        <UnratedNotice unrated={unrated} />
        {updatedAt === null && (
          <Explainer tone="notice">{t.portfolio.noPrices}</Explainer>
        )}
      </div>

      <section
        aria-label={t.portfolio.title}
        className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-x-10 gap-y-8"
      >
        <StatTile
          tone="raised"
          size="lg"
          label={t.portfolio.columns.marketValue}
          value={value !== null ? formatMoney(value) : DASH}
        />
        <StatTile
          tone="raised"
          size="lg"
          label={t.portfolio.columns.costBasis}
          value={formatMoney(invested)}
        />
        <StatTile
          tone="raised"
          size="lg"
          label={t.instrument.unrealizedPnL}
          value={
            unrealized !== null ? formatSignedMoney(unrealized).text : DASH
          }
          valueClass={signClass(unrealized)}
        />
        <StatTile
          tone="raised"
          size="lg"
          label={t.portfolio.returnPct}
          hint={{
            name: t.portfolio.returnPct,
            label: t.portfolio.returnPctHint,
          }}
          value={
            returnPct !== null
              ? formatPercent(returnPct, 1, { signed: true })
              : DASH
          }
          valueClass={signClass(returnPct)}
        />
      </section>

      <Section label={t.portfolio.title}>
        <PortfolioViewBar rows={rows} view={view} />
        {shown.length === 0 ? (
          <p className="pb-6 pt-2 text-[13px] text-muted">
            {t.portfolio.view.noMatch}
          </p>
        ) : (
          <PortfolioTable
            rows={shown}
            sort={sort}
            grouping={view.grouping}
            busy={busy}
          />
        )}
      </Section>

      <IngestModal size="md" dropzone />
    </>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
