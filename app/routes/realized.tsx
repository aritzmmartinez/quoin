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
  TaxYearPanel,
  InfoHint,
  signClass,
} from "~/components";
import type { Residence } from "~/core/domain";
import { fiscalYearOf, today } from "~/core/calendar";
import { computeRealizedGains } from "~/core/projections";
import { territoryRules } from "~/core/tax";
import {
  buildTaxYearView,
  type Copy,
  copyFromMatches,
  intlTag,
  groupRealizedByYear,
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
    | { view?: RealizedView; fiscal?: { residence: Residence } }
    | undefined;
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
  const locale = parseLocale(request.headers.get("Cookie"));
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

  return {
    view,
    years: groupRealizedByYear(rows, sort, tag),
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
    },
  };
}

export default function Realized({ loaderData }: Route.ComponentProps) {
  const { formatSignedMoney } = useFormat();
  const t = useCopy();
  const { view, years, totals, sort, real, fiscal } = loaderData;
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
          <span className="text-[13px] text-muted">
            {t.realized.resultNoun}
          </span>
          <span
            className={`font-mono text-[44px] font-extralight leading-none tracking-[-0.03em] ${signClass(totals.realizedPnL)}`}
          >
            {formatSignedMoney(totals.realizedPnL).text}
          </span>
        </div>
        <span className="flex items-center gap-2 pb-1 text-[13px] text-muted">
          <span className="font-mono text-text">{totals.count}</span>
          {t.realized.salesNoun(totals.count)}
          <InfoHint
            name={t.realized.about}
            label={
              <>
                <span>{t.realized.intro}</span>
                <span className="text-muted">{t.realized.avcoWarning}</span>
              </>
            }
          />
        </span>
      </section>
      <Section label={t.realized.title}>
        <RealizedTable years={years} totals={totals} sort={sort} busy={busy} />
      </Section>
    </>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
