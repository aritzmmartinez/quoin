import { randomUUID } from "node:crypto";

import Decimal from "decimal.js";
import { Link } from "react-router";
import { z } from "zod";

import type { Route } from "./+types/target";

import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
  PrismaTargetRepository,
} from "~/adapters/persistence";
import {
  buttonClass,
  EmptyState,
  Icon,
  NoteLink,
  Section,
  TargetLines,
  TargetVersions,
} from "~/components";
import { NewTargetVersion } from "~/components/target/NewTargetVersion";
import { ClampedNote } from "~/components/ui/ClampedNote";
import {
  BASE_CURRENCY,
  findIdMismatches,
  getActiveTarget,
  monthlyTotal,
  parseTargetLines,
  TargetParseError,
  targetOnDay,
  type PortfolioTarget,
} from "~/core/domain";
import { today } from "~/core/calendar";
import { computeMarketValues, computePositions } from "~/core/projections";
import {
  type Copy,
  copyFor,
  copyFromMatches,
  createFormat,
  buildRebalanceBase,
  parseLocale,
  realWeights,
  targetLinesText,
  toTargetRows,
  toTargetVersionRows,
  useCopy,
  useFormat,
} from "~/lib";
import { loadValuation } from "~/lib/rate-book.server";
import { loadResidence } from "~/lib/residence.server";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.target.title },
    { name: "description", content: t.meta.target.description },
  ];
}

type TargetData = Awaited<ReturnType<typeof loader>>;

function TargetActions({ data }: { data: unknown }) {
  const t = useCopy();
  const { active, defaultLines, today } = data as TargetData;
  return (
    <>
      {active && (
        <Link to="/projection" className={buttonClass()}>
          {t.projection.fromTarget}
        </Link>
      )}
      <NewTargetVersion defaultLines={defaultLines} today={today} />
    </>
  );
}

export const handle = {
  title: (t: Copy) => t.target.title,
  actions: TargetActions,
};

export async function loader(_: Route.LoaderArgs) {
  const [targets, instruments, events, { jurisdiction, calendarZone }] =
    await Promise.all([
      new PrismaTargetRepository().list(),
      new PrismaInstrumentRepository().list(),
      new PrismaLedgerRepository().list(),
      loadResidence(),
    ]);
  const now = new Date();

  const active = getActiveTarget(targets, today(jurisdiction.zone, now));

  const positions = computePositions(events, jurisdiction);
  const held = new Set(
    positions
      .filter((position) => !new Decimal(position.quantity).isZero())
      .map((position) => position.instrumentId),
  );
  const real = active
    ? realWeights(
        buildRebalanceBase(
          active,
          positions,
          computeMarketValues(
            positions,
            (await loadValuation(calendarZone, now)).prices,
            BASE_CURRENCY,
          ),
          instruments,
        ),
      )
    : null;

  const rows = active
    ? toTargetRows(active, new Map(instruments.map((i) => [i.id, i])), held)
    : [];

  return {
    active: active
      ? {
          name: active.name,
          activeFrom: active.activeFrom,
          note: active.note ?? null,
          total: monthlyTotal(active),
        }
      : null,
    rows,
    real,
    versions: toTargetVersionRows(targets, active?.id ?? null),
    today: today(jurisdiction.zone, now),
    defaultLines: active ? targetLinesText(active) : "",
  };
}

const createForm = z.object({
  name: z.string().trim().min(1),
  activeFrom: z.iso.date(),
  note: z.string().trim().default(""),
  lines: z.string().min(1),
});

const deleteForm = z.object({ id: z.string().min(1) });

export async function action({ request }: Route.ActionArgs) {
  const locale = parseLocale(request.headers.get("Cookie"));
  const t = copyFor(locale);
  const form = Object.fromEntries(await request.formData());

  if (form.intent === "delete") {
    const parsed = deleteForm.safeParse(form);
    if (!parsed.success) {
      return { ok: false as const, error: t.target.form.invalid };
    }
    await new PrismaTargetRepository().remove(parsed.data.id);
    return { ok: true as const };
  }

  const parsed = createForm.safeParse(form);
  if (!parsed.success) {
    return { ok: false as const, error: t.target.form.invalid };
  }

  const { activeFrom } = parsed.data;

  let target: PortfolioTarget;
  try {
    target = {
      id: randomUUID(),
      name: parsed.data.name,
      activeFrom,
      note: parsed.data.note === "" ? null : parsed.data.note,
      createdAt: new Date(),
      lines: parseTargetLines(parsed.data.lines),
    };
  } catch (error) {
    if (error instanceof TargetParseError) {
      return { ok: false as const, error: error.message };
    }
    throw error;
  }

  if (target.lines.length === 0) {
    return { ok: false as const, error: t.target.form.invalid };
  }

  const instruments = await new PrismaInstrumentRepository().list();
  const mismatches = findIdMismatches(
    target.lines,
    instruments.map((instrument) => instrument.id),
  );
  if (mismatches.length > 0) {
    return {
      ok: false as const,
      error: t.target.form.idMismatch(
        mismatches.map((m) => `${m.given} → ${m.likely}`).join(", "),
      ),
    };
  }

  const repository = new PrismaTargetRepository();
  const taken = targetOnDay(await repository.list(), activeFrom);
  if (taken) {
    return {
      ok: false as const,
      error: t.target.form.dayTaken(
        taken.name,
        createFormat(
          locale,
          (await loadResidence()).displayZone,
        ).formatCalendarDate(taken.activeFrom),
      ),
    };
  }

  try {
    await repository.create(target);
  } catch (error) {
    console.error("Recording a target version failed", error);
    return { ok: false as const, error: t.target.form.saveFailed };
  }

  return { ok: true as const };
}

export default function Target({ loaderData }: Route.ComponentProps) {
  const t = useCopy();
  const { formatMoney, formatCalendarDate } = useFormat();
  const { active, rows, real, versions, today } = loaderData;
  const copy = t.target;

  return (
    <>
      <div className="text-[13px] leading-relaxed text-muted">
        {copy.intro}{" "}
        <NoteLink title={copy.versionsAbout}>
          <p className="text-[14px] leading-relaxed text-body">
            {copy.versionsBody}
          </p>
        </NoteLink>
      </div>

      <div className="flex flex-wrap gap-x-12 gap-y-11">
        {active ? (
          <Section label={active.name} className="min-w-0 flex-[2_1_620px]">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-1.5">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-[18px] font-medium tracking-tight">
                    {active.name}
                  </h2>
                  <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-body">
                    {copy.history.active}
                  </span>
                </div>
                <span className="text-[13px] text-muted">
                  {copy.activeFrom(formatCalendarDate(active.activeFrom))}
                </span>
                {active.note && (
                  <ClampedNote
                    note={active.note}
                    lines={2}
                    title={copy.noteTitle(active.name)}
                  />
                )}
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[12px] text-muted">{copy.total}</span>
                <span className="font-mono text-[28px] font-light">
                  {formatMoney(active.total)}
                </span>
              </div>
            </div>
            <TargetLines rows={rows} real={real} />
          </Section>
        ) : (
          <div className="min-w-0 flex-[2_1_620px]">
            <EmptyState
              icon={Icon.target}
              {...(versions.length === 0 ? copy.none : copy.notYetActive)}
            />
          </div>
        )}

        {versions.length > 0 && (
          <Section
            title={copy.history.title}
            label={copy.history.title}
            actions={
              <span className="font-mono text-[12px] text-muted">
                {versions.length}
              </span>
            }
            className="min-w-0 flex-[1_1_300px]"
          >
            <TargetVersions versions={versions} today={today} />
          </Section>
        )}
      </div>
    </>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
