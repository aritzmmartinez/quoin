import { useNavigation } from "react-router";

import type { Route } from "./+types/realized";

import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
} from "~/adapters/persistence";
import {
  BasisNotice,
  EmptyState,
  Explainer,
  Icon,
  RealizedTable,
  RealizedViewTabs,
  Section,
  StatTile,
  TaxYearPanel,
  InfoHint,
  signClass,
} from "~/components";
import type { Residence } from "~/core/domain";
import { fiscalYearOf, today } from "~/core/calendar";
import { computeRealizedGains } from "~/core/projections";
import { savingsIncomeByType, territoryRules } from "~/core/tax";
import {
  buildTaxYearView,
  type Copy,
  copyFromMatches,
  intlTag,
  groupRealizedByYear,
  pageRealizedYears,
  parsePage,
  parsePageSize,
  listTaxYears,
  parseLocale,
  parseRealizedSort,
  parseRealizedView,
  type RealizedView,
  parseTaxYear,
  realizedTotals,
  taxExclusions,
  toRealizedRows,
  unclassifiedSales,
  useCopy,
  useFormat,
} from "~/lib";
import { resolveRealView } from "~/lib/real.server";
import { loadResidence } from "~/lib/residence.server";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.realized.title },
    { name: "description", content: t.meta.realized.description },
  ];
}

function RealizedActions({ data }: { data: unknown }) {
  const loaded = data as
    { view?: RealizedView; fiscal?: { residence: Residence } } | undefined;
  if (!loaded?.view || !loaded.fiscal) return null;
  return (
    <RealizedViewTabs value={loaded.view} residence={loaded.fiscal.residence} />
  );
}

export const handle = {
  title: (t: Copy) => t.realized.title,
  basis: true,
  parent: "/",
  actions: RealizedActions,
};

export async function loader({ request }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const view = parseRealizedView(params);
  const sort = parseRealizedSort(params);
  const cookie = request.headers.get("Cookie");
  const locale = parseLocale(cookie);
  const pageSize = parsePageSize(params, cookie);
  const tag = intlTag(locale);

  const [events, instruments, { jurisdiction, residence }] = await Promise.all([
    new PrismaLedgerRepository().list(),
    new PrismaInstrumentRepository().list(),
    loadResidence(),
  ]);
  const { zone } = jurisdiction;
  const now = new Date();

  const real = await resolveRealView(request, events, zone);
  const rows = toRealizedRows(
    computeRealizedGains(events, jurisdiction, real.revalue),
    instruments,
    zone,
  );

  const taxYears = listTaxYears(events, zone);
  const taxYear = parseTaxYear(params, taxYears, zone, now);

  const allYears = groupRealizedByYear(rows, sort, tag);
  const paged = pageRealizedYears(allYears, parsePage(params), pageSize);

  return {
    view,
    years: paged.years,
    page: paged.info,
    yearCount: allYears.length,
    pageSize,
    totals: realizedTotals(rows),
    sort,
    real: {
      basis: real.basis,
      active: real.active,
      reference: real.reference,
      missing: real.missing,
      hasIndex: real.hasIndex,
      syncedAt: real.syncedAt,
      checkStale: real.checkStale,
    },
    fiscal: {
      territory: jurisdiction.territory,
      residence,
      noRate: taxExclusions(events, instruments),
      unclassified: unclassifiedSales(events, instruments),
      years: taxYears,
      year: taxYear,
      currentYear: fiscalYearOf(now, zone),
      view:
        view !== "tax" || taxYear === null
          ? null
          : buildTaxYearView(
              events,
              instruments,
              taxYear,
              jurisdiction,
              today(zone, now),
            ),
      incomeByType:
        view !== "tax" || taxYear === null
          ? null
          : savingsIncomeByType(events, taxYear, zone),
    },
  };
}

export default function Realized({ loaderData }: Route.ComponentProps) {
  const { formatPercent, formatSignedMoney } = useFormat();
  const t = useCopy();
  const { view, years, page, yearCount, pageSize, totals, sort, real, fiscal } =
    loaderData;
  const navigation = useNavigation();
  const busy = navigation.state === "loading";

  if (view === "tax") {
    return (
      <>
        <div className="flex flex-col gap-3 empty:hidden">
          {fiscal.noRate.length > 0 && (
            <Explainer tone="notice">
              {t.common.noRateTax(fiscal.noRate.join(", "))}
            </Explainer>
          )}
          {fiscal.unclassified.length > 0 && (
            <Explainer tone="notice">
              {t.common.unclassifiedTax(
                fiscal.unclassified.join(", "),
                territoryRules(fiscal.territory).citations.repurchase,
              )}
            </Explainer>
          )}
        </div>
        <TaxYearPanel
          years={fiscal.years}
          year={fiscal.year}
          currentYear={fiscal.currentYear}
          territory={fiscal.territory}
          view={fiscal.view}
          incomeByType={fiscal.incomeByType}
          pageSize={pageSize}
        />
      </>
    );
  }

  if (totals.count === 0) {
    return (
      <EmptyState
        icon={Icon.realized}
        title={t.realized.empty.title}
        body={t.realized.empty.body}
      />
    );
  }

  return (
    <>
      <BasisNotice {...real} />
      <section className="flex flex-wrap items-end gap-x-16 gap-y-6">
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-1.5 text-[13px] text-muted">
            {t.realized.resultNoun}
            <InfoHint
              size={18}
              name={t.realized.about}
              label={
                <>
                  <span>{t.realized.intro}</span>
                  <span className="text-muted">{t.realized.avcoWarning}</span>
                </>
              }
            />
          </span>
          <span
            className={`font-mono text-[44px] font-extralight leading-none tracking-[-0.03em] ${signClass(totals.realizedPnL)}`}
          >
            {formatSignedMoney(totals.realizedPnL).text}
          </span>
        </div>
      </section>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-x-10 gap-y-8">
        <StatTile
          tone="raised"
          label={t.realized.stats.gains}
          value={formatSignedMoney(totals.gains).text}
          valueClass={signClass(totals.gains)}
        />
        <StatTile
          tone="raised"
          label={t.realized.stats.losses}
          value={formatSignedMoney(totals.losses).text}
          valueClass={signClass(totals.losses)}
        />
        <StatTile
          tone="raised"
          label={t.realized.stats.count}
          value={String(totals.count)}
        />
        <StatTile
          tone="raised"
          label={t.realized.stats.winners}
          value={formatPercent(String(totals.winners / totals.count), 0)}
        />
      </div>
      <Section label={t.realized.title}>
        <RealizedTable
          years={years}
          page={page}
          yearCount={yearCount}
          totals={totals}
          sort={sort}
          busy={busy}
        />
      </Section>
    </>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
