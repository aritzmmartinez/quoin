import { useState } from "react";
import {
  Link,
  type ShouldRevalidateFunctionArgs,
  useSearchParams,
} from "react-router";
import { z } from "zod";

import type { Route } from "./+types/instruments";

import {
  HoldingsParseError,
  parseHoldingsCsv,
} from "~/adapters/ingestion/holdings";
import {
  PrismaHoldingsRepository,
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
  PrismaPriceRepository,
} from "~/adapters/persistence";
import {
  EmptyState,
  Icon,
  IngestModal,
  InstrumentsTable,
  NoteLink,
  Pagination,
  RebuildHistories,
  Section,
  SegmentedLinks,
} from "~/components";
import { InstrumentEditor } from "~/components/instruments/InstrumentEditor";
import { UnratedNotice } from "~/components/ui/UnratedNotice";
import { today } from "~/core/calendar";
import {
  BASE_CURRENCY,
  KINDS_NEEDING_LEAF,
  storedExposure,
  exposureKindSchema,
  terPercentSchema,
  thesisSchema,
} from "~/core/domain";
import { computeMarketValues, computePositions } from "~/core/projections";

import {
  type Copy,
  copyFor,
  FILTER_PARAM,
  filterInstruments,
  holdingsDay,
  type InstrumentFilter,
  PENDING_KINDS,
  parseInstrumentFilter,
  pendingCounts,
  QUERY_PARAM,
  viewOnlyChange,
  copyFromMatches,
  intlTag,
  needsMapping,
  PAGE_PARAM,
  paginate,
  parsePage,
  parsePageSize,
  parseLocale,
  toInstrumentListItems,
  useCopy,
} from "~/lib";
import { loadValuation } from "~/lib/rate-book.server";
import { loadResidence } from "~/lib/residence.server";
import { openInstrumentIds, unratedNames } from "~/lib/unrated";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.instruments.title },
    { name: "description", content: t.meta.instruments.description },
  ];
}

function InstrumentsActions({ data }: { data: unknown }) {
  const { items } = data as Awaited<ReturnType<typeof loader>>;
  const rebuildable = items.flatMap((item) =>
    item.quoteSymbol
      ? [
          {
            id: item.id,
            name: item.name,
            symbol: item.quoteSymbol,
            historyStart: item.historyStart,
          },
        ]
      : [],
  );
  return <RebuildHistories targets={rebuildable} />;
}

export const handle = {
  title: (t: Copy) => t.instruments.title,
  actions: InstrumentsActions,
};

export async function loader({ request }: Route.LoaderArgs) {
  const { jurisdiction, calendarZone } = await loadResidence();
  const priceRepository = new PrismaPriceRepository();
  const [
    events,
    instruments,
    valuation,
    holdings,
    blocks,
    candleTimes,
    dailyHistoryIds,
  ] = await Promise.all([
    new PrismaLedgerRepository().list(),
    new PrismaInstrumentRepository().list(),
    loadValuation(calendarZone),
    new PrismaHoldingsRepository().all(),
    new PrismaHoldingsRepository().blocks(),
    priceRepository.candleTimes(),
    priceRepository.dailyHistoryIds(),
  ]);

  const positions = computePositions(events, jurisdiction);
  const marketValues = computeMarketValues(
    positions,
    valuation.prices,
    BASE_CURRENCY,
  );
  const cookie = request.headers.get("Cookie");
  const tag = intlTag(parseLocale(cookie));
  const items = toInstrumentListItems(
    instruments,
    positions,
    marketValues,
    holdings,
    tag,
    candleTimes,
    dailyHistoryIds,
    blocks,
  );

  return {
    items,
    pageSize: parsePageSize(new URL(request.url).searchParams, cookie),
    unmapped: needsMapping(items).length,
    unrated: unratedNames(
      valuation.unrated,
      instruments,
      openInstrumentIds(positions),
      tag,
    ),
  };
}

const exposureForm = z.object({
  id: z.string().min(1),
  exposureKind: z.union([exposureKindSchema, z.literal("")]),
  exposureLeafId: z.string().trim().default(""),
  ter: z.string().trim().default(""),
  hedgedToBase: z.string().optional(),
  thesis: z.union([thesisSchema, z.literal("")]),
});

const holdingsForm = z.object({
  id: z.string().min(1),
  csv: z.string().min(1),
  identity: z.string().optional(),
  name: z.string().optional(),
  weight: z.string().optional(),
  asOf: z.string().optional(),
});

export async function action({ request }: Route.ActionArgs) {
  const t = copyFor(parseLocale(request.headers.get("Cookie")));
  const form = Object.fromEntries(await request.formData());
  if (form.intent === "holdings") return importHoldings(t, form);

  const parsed = exposureForm.safeParse(form);
  if (!parsed.success) {
    return { ok: false as const, error: t.instruments.invalid };
  }

  const { id, exposureKind, exposureLeafId } = parsed.data;
  const kind = exposureKind === "" ? null : exposureKind;

  if (kind && KINDS_NEEDING_LEAF.includes(kind) && exposureLeafId === "") {
    return { ok: false as const, error: t.instruments.leafRequired };
  }

  let ter: string | null = null;
  if (parsed.data.ter !== "") {
    const fee = terPercentSchema.safeParse(parsed.data.ter);
    if (!fee.success) {
      return { ok: false as const, error: t.instruments.terInvalid };
    }
    ter = fee.data;
  }

  const repository = new PrismaInstrumentRepository();
  const exposure = storedExposure(kind, exposureLeafId);
  await repository.setExposure(id, exposure.kind, exposure.leafId);
  await repository.setTer(id, ter);
  await repository.setHedgedToBase(id, parsed.data.hedgedToBase === "1");
  await repository.setThesis(
    id,
    parsed.data.thesis === "" ? null : parsed.data.thesis,
  );
  return { ok: true as const };
}

async function importHoldings(t: Copy, form: Record<string, unknown>) {
  const parsed = holdingsForm.safeParse(form);
  if (!parsed.success) {
    return { ok: false as const, error: t.instruments.invalid };
  }
  const { id, csv, identity, name, weight, asOf } = parsed.data;

  const instrument = await new PrismaInstrumentRepository().get(id);
  if (!instrument) {
    return { ok: false as const, error: t.instruments.invalid };
  }
  if (instrument.exposureKind !== "EQUITY_FUND") {
    return { ok: false as const, error: t.holdings.notAFund };
  }

  try {
    const result = parseHoldingsCsv(csv, {
      ...(identity ? { identity } : {}),
      ...(name ? { name } : {}),
      ...(weight ? { weight } : {}),
    });

    const { calendarZone } = await loadResidence();
    const day = holdingsDay({
      detected: result.asOf,
      chosen: asOf ? asOf : null,
      today: today(calendarZone, new Date()),
    });
    if (!day.ok) {
      return {
        ok: false as const,
        error:
          day.reason === "future-day"
            ? t.holdings.futureDay
            : t.holdings.invalidDay,
      };
    }
    const imported = await new PrismaHoldingsRepository().replaceFor(
      id,
      result.holdings.map((h) => ({
        instrumentId: id,
        identity: h.identity,
        identityKind: h.identityKind,
        name: h.name,
        weight: h.weight,
      })),
      { asOf: day.asOf, asOfInferred: day.asOfInferred },
    );
    return { ok: true as const, imported };
  } catch (e) {
    if (e instanceof HoldingsParseError) {
      return { ok: false as const, error: e.message };
    }
    console.error("Holdings import failed for", id, e);
    return { ok: false as const, error: t.holdings.saveFailed };
  }
}

export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (viewOnlyChange({ currentUrl, nextUrl, formMethod })) return false;
  return defaultShouldRevalidate;
}

export default function Instruments({ loaderData }: Route.ComponentProps) {
  const t = useCopy();
  const copy = t.instruments;
  const { items, pageSize, unmapped, unrated } = loaderData;
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<string | null>(null);
  const filter = parseInstrumentFilter(params);
  const query = params.get(QUERY_PARAM) ?? "";
  const coarse = items.filter((item) => item.coarseHistory);
  const counts = pendingCounts(items);
  const shown = paginate(
    filterInstruments(items, filter, query),
    parsePage(params),
    pageSize,
  );
  const editingItem = items.find((item) => item.id === editing);

  const hrefFor = (next: InstrumentFilter): string => {
    const p = new URLSearchParams(params);
    p.delete(PAGE_PARAM);
    if (next === "all") p.delete(FILTER_PARAM);
    else p.set(FILTER_PARAM, next);
    return `?${p.toString()}`;
  };

  const setQuery = (value: string) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        p.delete(PAGE_PARAM);
        if (value === "") p.delete(QUERY_PARAM);
        else p.set(QUERY_PARAM, value);
        return p;
      },
      { replace: true, preventScrollReset: true },
    );

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Icon.instruments}
        title={copy.empty.title}
        body={copy.empty.body}
      >
        <IngestModal variant="primary" size="md" />
      </EmptyState>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-2 text-[13px] leading-relaxed text-muted">
        <div>
          {copy.intro}{" "}
          <NoteLink title={copy.why}>
            <p className="text-[14px] leading-relaxed text-body">
              {copy.whyBody}
            </p>
          </NoteLink>
        </div>
        {coarse.length > 0 && (
          <p>
            {copy.history.coarse(
              coarse.length,
              coarse.map((item) => item.name).join(", "),
            )}
          </p>
        )}
        {unmapped > 0 && <p>{copy.unmappedHint(unmapped)}</p>}
      </div>

      <UnratedNotice unrated={unrated} />

      <section
        aria-label={copy.pending.label}
        className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-x-10 gap-y-8"
      >
        {PENDING_KINDS.map((kind) => {
          const active = filter === kind;
          return (
            <Link
              key={kind}
              to={hrefFor(active ? "all" : kind)}
              preventScrollReset
              aria-current={active ? "true" : undefined}
              className={`group flex flex-col gap-1.5 border-t pt-5 transition-colors ${
                active ? "border-text" : "border-border-subtle"
              }`}
            >
              <span
                className={`text-[32px] font-extralight tabular-nums leading-none ${
                  counts[kind] === 0 ? "text-muted" : "text-text"
                }`}
              >
                {counts[kind]}
              </span>
              <span
                className={`text-[14px] group-hover:text-text ${
                  counts[kind] === 0 ? "text-muted" : "text-body"
                }`}
              >
                {copy.pending[kind].label}
              </span>
              <span className="text-[12px] text-muted">
                {copy.pending[kind].sub}
              </span>
            </Link>
          );
        })}
      </section>

      <Section label={t.nav.instruments}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedLinks<InstrumentFilter>
            label={copy.filters.label}
            value={filter}
            segments={(
              ["all", "pending", "held", "closed", "noThesis"] as const
            ).map((key) => ({
              key,
              label: copy.filters[key],
              href: hrefFor(key),
            }))}
          />
          <label className="flex h-9 items-center gap-2 rounded-full border border-border px-3.5 text-muted focus-within:border-muted">
            <Icon.search size={16} className="shrink-0" />
            <span className="sr-only">{copy.search}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.search}
              className="w-44 min-w-0 bg-transparent text-[13px] text-text outline-none"
            />
          </label>
        </div>
        <InstrumentsTable items={shown.items} onOpen={setEditing} />
        <Pagination info={shown.info} />
        <p className="text-[12px] text-muted">{copy.rowHint}</p>
      </Section>

      {editingItem && (
        <InstrumentEditor
          key={editingItem.id}
          item={editingItem}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
