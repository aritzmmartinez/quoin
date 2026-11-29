import { Link } from "react-router";

import type { Route } from "./+types/opportunity-cost";

import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
} from "~/adapters/persistence";
import {
  EmptyState,
  Icon,
  IngestModal,
  OpportunityTable,
  Explainer,
  SignedMoney,
  StatTile,
  signClass,
  signedPercent,
  InfoHint,
  Section,
} from "~/components";
import { buttonClass } from "~/components/ui/Button";
import { UnratedNotice } from "~/components/ui/UnratedNotice";
import type { ExcludedPurchases } from "~/core/projections";
import {
  type Copy,
  copyFromMatches,
  intlTag,
  namesOf,
  parseLocale,
  parseBenchmark,
  toOpportunityRows,
  useCopy,
  useFormat,
} from "~/lib";
import { loadOpportunityCost } from "~/lib/opportunity-cost.server";
import { loadValuation } from "~/lib/rate-book.server";
import { loadResidence } from "~/lib/residence.server";
import { unratedNames } from "~/lib/unrated";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.opportunity.title },
    { name: "description", content: t.meta.opportunity.description },
  ];
}

function OpportunityActions({ data }: { data: unknown }) {
  const t = useCopy();
  const symbol = (data as { symbol?: string } | undefined)?.symbol;
  return (
    <Link to="/settings" className={buttonClass()}>
      {symbol ? <span className="font-mono">{symbol}</span> : null}
      {t.opportunity.chooseBenchmark}
    </Link>
  );
}

export const handle = {
  title: (t: Copy) => t.opportunity.title,
  parent: "/",
  actions: OpportunityActions,
};

export async function loader({ request }: Route.LoaderArgs) {
  const { calendarZone } = await loadResidence();
  const cookie = request.headers.get("Cookie");
  const [events, instruments, valuation] = await Promise.all([
    new PrismaLedgerRepository().list(),
    new PrismaInstrumentRepository().list(),
    loadValuation(calendarZone),
  ]);

  const view = await loadOpportunityCost(
    events,
    instruments,
    valuation,
    parseBenchmark(cookie),
    calendarZone,
  );
  if (!view.ok) {
    return { ok: false as const, symbol: view.symbol, reason: view.reason };
  }

  const { result } = view;
  return {
    ok: true as const,
    symbol: view.symbol,
    benchmarkName: view.benchmarkName,
    totals: {
      realValue: result.realValue,
      benchmarkValue: result.benchmarkValue,
      difference: result.difference,
      realizedProceeds: result.realizedProceeds,
      realMwr: result.realMwr,
      benchmarkMwr: result.benchmarkMwr,
      mwrDifference: result.mwrDifference,
    },
    rows: toOpportunityRows(result.lines, instruments),
    unpriced: namesOf(result.unpricedInstrumentIds, instruments),
    unrated: unratedNames(
      valuation.unrated,
      instruments,
      result.unpricedInstrumentIds,
      intlTag(parseLocale(cookie)),
    ),
    truncated: result.truncated,
    stale: result.stale,
    gaps: result.gaps,
  };
}

function ExcludedNotice<T extends ExcludedPurchases>({
  excluded,
  text,
}: {
  excluded: T | null;
  text: (excluded: T, amount: string) => string;
}) {
  const { formatMoney } = useFormat();
  if (!excluded) return null;
  return (
    <Explainer tone="notice">
      {text(excluded, formatMoney(excluded.amount))}
    </Explainer>
  );
}

export default function OpportunityCost({ loaderData }: Route.ComponentProps) {
  const { formatMoney, formatSignedMoney, formatCalendarDate, formatPercent } =
    useFormat();
  const t = useCopy();
  const o = t.opportunity;

  if (!loaderData.ok) {
    return (
      <EmptyState
        icon={Icon.opportunityCost}
        title={o.title}
        body={
          loaderData.reason === "unmapped"
            ? o.unmapped(loaderData.symbol)
            : o.noHistory(loaderData.symbol)
        }
      >
        <Link to="/settings" className={buttonClass()}>
          {o.chooseBenchmark}
        </Link>
      </EmptyState>
    );
  }

  const { symbol, totals, rows, unpriced, unrated, truncated, stale, gaps } =
    loaderData;
  const notice = {
    symbol,
    refresh: t.instruments.sync.action,
    redownload: t.instruments.history.redownload(symbol),
    portfolio: t.nav.portfolio,
    instruments: t.nav.instruments,
  };

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Icon.opportunityCost}
        title={o.empty.title}
        body={o.empty.body}
      >
        <IngestModal variant="primary" size="md" />
      </EmptyState>
    );
  }

  return (
    <>
      <section className="flex flex-col gap-3">
        <span className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
          {o.headlinePre} <span className="font-mono text-text">{symbol}</span>{" "}
          {o.headlinePost}
          <InfoHint
            size={18}
            name={o.about}
            label={
              <>
                <span>{o.intro(symbol)}</span>
                <span className="text-muted">{o.taxWarning}</span>
              </>
            }
          />
        </span>
        <span
          className={`font-mono text-[clamp(44px,7vw,64px)] font-extralight leading-none tracking-[-0.04em] ${signClass(totals.difference)}`}
        >
          {formatSignedMoney(totals.difference).text}
        </span>
        <span className="text-[13px] text-muted">{o.stats.difference.sub}</span>
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-x-10 gap-y-8">
        <StatTile
          tone="raised"
          label={o.stats.real.label}
          sub={o.stats.real.sub}
          value={formatMoney(totals.realValue)}
          hint={
            totals.realizedProceeds === "0"
              ? undefined
              : {
                  name: o.stats.real.label,
                  label: o.proceeds(formatMoney(totals.realizedProceeds)),
                }
          }
        />
        <StatTile
          tone="raised"
          label={o.stats.benchmark.label}
          sub={o.stats.benchmark.sub}
          value={formatMoney(totals.benchmarkValue)}
        />
        <StatTile
          tone="raised"
          label={o.stats.realMwr.label}
          sub={
            totals.realMwr === null ? o.stats.unavailable : o.stats.realMwr.sub
          }
          value={signedPercent(formatPercent, totals.realMwr)}
          valueClass={signClass(totals.realMwr)}
        />
        <StatTile
          tone="raised"
          label={o.stats.benchmarkMwr.label}
          sub={
            totals.benchmarkMwr === null
              ? o.stats.unavailable
              : o.stats.benchmarkMwr.sub
          }
          value={signedPercent(formatPercent, totals.benchmarkMwr)}
          valueClass={signClass(totals.benchmarkMwr)}
        />
        <StatTile
          tone="raised"
          label={o.stats.mwrDifference.label}
          sub={
            totals.mwrDifference === null
              ? o.stats.unavailable
              : o.stats.mwrDifference.sub
          }
          value={signedPercent(formatPercent, totals.mwrDifference)}
          valueClass={signClass(totals.mwrDifference)}
        />
      </div>

      <div className="flex flex-col gap-3 empty:hidden">
        <ExcludedNotice
          excluded={truncated}
          text={(e, amount) =>
            o.truncated({
              ...notice,
              day: formatCalendarDate(e.firstDay),
              count: e.count,
              amount,
            })
          }
        />
        <ExcludedNotice
          excluded={stale}
          text={(e, amount) =>
            o.stale({
              ...notice,
              day: formatCalendarDate(e.lastDay),
              count: e.count,
              amount,
            })
          }
        />
        <ExcludedNotice
          excluded={gaps}
          text={(e, amount) => o.gaps({ ...notice, count: e.count, amount })}
        />
        {unpriced.length > 0 && (
          <Explainer tone="notice">{o.unpriced(unpriced.join(", "))}</Explainer>
        )}
        <UnratedNotice unrated={unrated} />
      </div>

      <Section
        title={
          <span className="flex items-center gap-1.5">
            {o.table.title}
            <InfoHint
              size={18}
              name={o.table.noteTitle}
              label={
                <>
                  <span>{o.table.note}</span>
                  <span className="text-muted">{o.nominal}</span>
                </>
              }
            />
          </span>
        }
        label={o.table.title}
        actions={
          <span className="font-mono text-[14px]">
            <SignedMoney value={totals.difference} />
          </span>
        }
      >
        <OpportunityTable rows={rows} />
      </Section>
    </>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
