import { useLocation, useNavigation } from "react-router";

import type { Route } from "./+types/movements";

import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
} from "~/adapters/persistence";
import {
  buttonClass,
  EmptyState,
  Explainer,
  Icon,
  IngestModal,
  MovementFiltersBar,
  MovementsTable,
  Section,
  signClass,
  StatTile,
} from "~/components";
import { fiscalYearOf, periodOf } from "~/core/calendar";
import {
  type Copy,
  copyFromMatches,
  filterMovements,
  type Format,
  monthNets,
  netCashFlow,
  paginate,
  parseMovementFilters,
  parsePage,
  parsePageSize,
  toMovementRows,
  useCopy,
  useFormat,
  yearsOf,
  yearTotals,
} from "~/lib";
import { loadResidence } from "~/lib/residence.server";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.movements.title },
    { name: "description", content: t.meta.movements.description },
  ];
}

type MovementsData = Awaited<ReturnType<typeof loader>>;

function MovementsActions({ data }: { data: unknown }) {
  const t = useCopy();
  const { search } = useLocation();
  const { count } = data as MovementsData;
  if (count === 0) return null;
  return (
    <>
      <a
        href={`/movements.csv${search}`}
        download
        title={t.movements.exportHint}
        className={buttonClass()}
      >
        <Icon.download size={16} />
        {t.movements.export}
      </a>
      <IngestModal variant="primary" size="md" />
    </>
  );
}

export const handle = {
  title: (t: Copy) => t.movements.title,
  subtitle: (t: Copy, data: unknown, f: Format) => {
    const { count, net } = data as MovementsData;
    return count > 0 ? t.movements.summary(count, f.formatMoney(net)) : null;
  },
  actions: MovementsActions,
};

export async function loader({ request }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const filters = parseMovementFilters(params);

  const [{ calendarZone: zone }, events, instruments] = await Promise.all([
    loadResidence(),
    new PrismaLedgerRepository().list(),
    new PrismaInstrumentRepository().list(),
  ]);

  const all = toMovementRows(events, instruments);
  const filtered = filterMovements(all, filters, zone);
  const { items, info } = paginate(
    filtered,
    parsePage(params),
    parsePageSize(params, request.headers.get("Cookie")),
  );
  const nets = monthNets(filtered, zone);
  const rows = items.map((row) => ({
    ...row,
    period: periodOf(new Date(row.t), zone),
  }));
  const totalsYear = filters.year ?? fiscalYearOf(new Date(), zone);

  return {
    rows,
    info,
    count: all.length,
    net: netCashFlow(all),
    filters,
    years: yearsOf(all, zone),
    instrumentName:
      filters.instrument === null
        ? null
        : (instruments.find((i) => i.id === filters.instrument)?.name ??
          filters.instrument),
    totalsYear,
    totals: yearTotals(events, totalsYear, zone, filters.broker),
    monthNets: Object.fromEntries(
      [...new Set(rows.map((row) => row.period))].map((period) => [
        period,
        nets.get(period) ?? "0.00",
      ]),
    ),
  };
}

export default function Movements({ loaderData }: Route.ComponentProps) {
  const t = useCopy();
  const { formatMoney, formatSignedMoney } = useFormat();
  const {
    rows,
    info,
    count,
    filters,
    years,
    instrumentName,
    totalsYear,
    totals,
    monthNets,
  } = loaderData;
  const navigation = useNavigation();
  const busy = navigation.state === "loading";
  const copy = t.movements;

  if (count === 0) {
    return (
      <EmptyState
        icon={Icon.movements}
        title={copy.emptyScreen.title}
        body={copy.emptyScreen.body}
      >
        <IngestModal variant="primary" size="md" />
      </EmptyState>
    );
  }

  const income = formatSignedMoney(totals.income);
  return (
    <>
      <section
        aria-label={copy.totals.label(totalsYear)}
        className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-x-10 gap-y-8"
      >
        <StatTile
          tone="raised"
          size="lg"
          label={copy.totals.contributed(totalsYear)}
          value={formatMoney(totals.contributed)}
          hint={{
            name: copy.totals.contributed(totalsYear),
            label: copy.totals.contributedHint,
          }}
        />
        <StatTile
          tone="raised"
          size="lg"
          label={copy.totals.withdrawn(totalsYear)}
          value={formatMoney(totals.withdrawn)}
        />
        <StatTile
          tone="raised"
          size="lg"
          label={copy.totals.income}
          value={income.text}
          valueClass={signClass(totals.income)}
        />
        <StatTile
          tone="raised"
          size="lg"
          label={copy.totals.fees}
          value={formatMoney(totals.fees)}
        />
      </section>

      <Section
        label={copy.title}
        className={`transition-opacity ${busy ? "opacity-60" : ""}`}
      >
        <MovementFiltersBar
          filters={filters}
          years={years}
          instrumentName={instrumentName}
        />
        {rows.length === 0 ? (
          <p className="pb-6 pt-2 text-[13px] text-muted">
            {copy.filters.noMatch}
          </p>
        ) : (
          <MovementsTable rows={rows} info={info} monthNets={monthNets} />
        )}
        <Explainer tone="footnote">{copy.amountHint}</Explainer>
        <Explainer tone="footnote">{copy.exportHint}</Explainer>
      </Section>
    </>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
