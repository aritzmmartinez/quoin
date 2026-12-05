import type { ReactNode } from "react";

import type { Route } from "./+types/settings";

import { data } from "react-router";

import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
  PrismaPriceRepository,
  PrismaSettingsRepository,
} from "~/adapters/persistence";
import {
  BenchmarkSetting,
  LocaleSetting,
  ThemeSetting,
  ThresholdSetting,
} from "~/components";
import { DevicesSection } from "~/components/settings/DevicesSection";
import { ExternalDataSource } from "~/components/settings/ExternalDataSource";
import { ResidenceSetting } from "~/components/settings/ResidenceSetting";
import { SettingRow as Row } from "~/components/settings/SettingRow";
import { useFxRefresh } from "~/components/settings/use-fx-refresh";
import { useIpcRefresh } from "~/components/settings/use-ipc-refresh";
import { usePriceRefresh } from "~/components/settings/use-price-refresh";
import { Select } from "~/components/ui/Select";
import { residenceSchema } from "~/core/domain";
import {
  benchmarkCandidates,
  convertibleStarts,
  type Copy,
  copyFromMatches,
  intlTag,
  parseBenchmark,
  parseLocale,
  parseThreshold,
  useCopy,
} from "~/lib";
import { loadExternalData } from "~/lib/external-data.server";
import { loadRateBook } from "~/lib/rate-book.server";
import { loadResidence } from "~/lib/residence.server";
import { loadDevices } from "~/lib/sync-devices.server";
import { APP_VERSION } from "~/lib/version.server";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.settings.title },
    { name: "description", content: t.meta.settings.description },
  ];
}

export const handle = {
  title: (t: Copy) => t.settings.title,
  subtitle: (t: Copy, data: unknown) => {
    const version = (data as { version?: string } | undefined)?.version;
    return version ? t.settings.subtitle(version) : null;
  },
};

export async function loader({ request }: Route.LoaderArgs) {
  const cookie = request.headers.get("Cookie");
  const benchmark = parseBenchmark(cookie);
  const prices = new PrismaPriceRepository();
  const [instruments, events, latest, { calendarZone, residence }] =
    await Promise.all([
      new PrismaInstrumentRepository().list(),
      new PrismaLedgerRepository().list(),
      prices.latest(),
      loadResidence(),
    ]);

  const currencies = [...new Set([...latest.values()].map((s) => s.currency))];
  const [book, starts] = await Promise.all([
    loadRateBook(currencies),
    Promise.all(
      currencies.map(
        async (currency) =>
          [currency, await prices.historyStarts(currency)] as const,
      ),
    ),
  ]);

  return {
    version: APP_VERSION,
    residence,
    threshold: parseThreshold(cookie),
    benchmark,
    candidates: benchmarkCandidates(
      instruments,
      convertibleStarts(new Map(starts), book, calendarZone),
      intlTag(parseLocale(cookie)),
    ),
    external: await loadExternalData(instruments, events, latest, benchmark),
    devices: await loadDevices(request),
  };
}

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  if (form.get("intent") !== "residence") {
    throw data({ error: "unknown-intent" }, { status: 400 });
  }
  const parsed = residenceSchema.safeParse(form.get("residence"));
  if (!parsed.success) {
    throw data({ error: "unknown-residence" }, { status: 400 });
  }
  await new PrismaSettingsRepository().setResidence(parsed.data);
  return { ok: true };
}

const CURRENCIES = [
  { value: "EUR", label: "EUR", desc: "Euro" },
  { value: "USD", label: "USD", desc: "Dólar estadounidense" },
  { value: "GBP", label: "GBP", desc: "Libra esterlina" },
  { value: "CHF", label: "CHF", desc: "Franco suizo" },
] as const;

export default function Settings({ loaderData }: Route.ComponentProps) {
  const { residence, threshold, benchmark, candidates, external, devices } =
    loaderData;
  const t = useCopy();
  const s = t.settings;
  const d = s.externalData;
  const prices = usePriceRefresh(
    external.prices.YAHOO.syncTargets,
    external.unmapped,
  );
  const cryptoPrices = usePriceRefresh(external.prices.KRAKEN.syncTargets, {
    open: 0,
    closed: 0,
  });
  const inflation = useIpcRefresh();
  const rates = useFxRefresh();

  return (
    <div className="flex flex-col gap-12">
      <Section title={s.appearance.title} desc={s.appearance.desc}>
        <Row label={s.appearance.theme.label} hint={s.appearance.theme.hint}>
          <ThemeSetting />
        </Row>
      </Section>

      <Section title={s.preferences.title} desc={s.preferences.desc}>
        <Row
          label={s.preferences.currency.label}
          hint={s.preferences.currency.hint}
          soon={s.soon}
        >
          <Select
            label={s.preferences.currency.label}
            value="EUR"
            options={CURRENCIES}
            onChange={() => undefined}
            disabled
          />
        </Row>
        <Row label={s.preferences.language.label}>
          <LocaleSetting />
        </Row>
      </Section>

      <Section title={s.tax.title} desc={s.tax.desc}>
        <Row
          label={s.tax.residence.label}
          detail={
            <>
              <span className="text-[12px] leading-relaxed text-muted">
                {s.tax.residence.help}
              </span>
              <span className="text-[12px] text-muted">
                {s.tax.residence.ceutaMelilla}
              </span>
            </>
          }
        >
          <ResidenceSetting residence={residence} />
        </Row>
      </Section>

      <Section title={s.portfolio.title} desc={s.portfolio.desc}>
        <Row
          label={s.portfolio.threshold.label}
          hint={s.portfolio.threshold.hint}
        >
          <ThresholdSetting threshold={threshold} />
        </Row>
        <Row
          label={s.portfolio.benchmark.label}
          hint={s.portfolio.benchmark.hint}
        >
          <BenchmarkSetting benchmark={benchmark} candidates={candidates} />
        </Row>
      </Section>

      <Section title={d.title} desc={d.desc}>
        <ExternalDataSource
          label={d.prices.label}
          hint={d.prices.hint}
          status={external.prices.YAHOO.status}
          refresh={prices.refresh}
          busy={prices.busy}
        />
        <ExternalDataSource
          label={d.cryptoPrices.label}
          hint={d.cryptoPrices.hint}
          status={external.prices.KRAKEN.status}
          refresh={cryptoPrices.refresh}
          busy={cryptoPrices.busy}
        />
        <ExternalDataSource
          label={d.inflation.label}
          hint={d.inflation.hint}
          status={external.inflation}
          refresh={inflation.refresh}
          busy={inflation.busy}
        />
        <ExternalDataSource
          label={d.rates.label}
          hint={d.rates.hint}
          status={external.rates}
          idle={t.fx.sync.none}
          refresh={rates.refresh}
          busy={rates.busy}
        />
      </Section>

      <Section title={s.devices.title} desc={s.devices.desc}>
        <DevicesSection view={devices} />
      </Section>
    </div>
  );
}

function Section({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: ReactNode;
}) {
  return (
    <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] items-start gap-x-12 gap-y-4 border-t border-border-subtle pt-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-[18px] font-medium tracking-tight">{title}</h2>
        <p className="max-w-[48ch] text-[13px] leading-relaxed text-muted">
          {desc}
        </p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
