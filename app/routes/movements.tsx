import { useNavigation } from "react-router";

import type { Route } from "./+types/movements";

import {
  PrismaInstrumentRepository,
  PrismaLedgerRepository,
} from "~/adapters/persistence";
import {
  EmptyState,
  Explainer,
  Icon,
  IngestModal,
  MovementsTable,
  Section,
} from "~/components";
import {
  type Copy,
  copyFromMatches,
  type Format,
  netCashFlow,
  paginate,
  parsePage,
  parsePageSize,
  toMovementRows,
  useCopy,
} from "~/lib";

export function meta({ matches }: Route.MetaArgs) {
  const t = copyFromMatches(matches);
  return [
    { title: t.meta.movements.title },
    { name: "description", content: t.meta.movements.description },
  ];
}

type MovementsData = Awaited<ReturnType<typeof loader>>;

function MovementsActions({ data }: { data: unknown }) {
  const { info } = data as MovementsData;
  return info.total > 0 ? <IngestModal variant="primary" size="md" /> : null;
}

export const handle = {
  title: (t: Copy) => t.movements.title,
  subtitle: (t: Copy, data: unknown, f: Format) => {
    const { info, net } = data as MovementsData;
    return info.total > 0
      ? t.movements.summary(info.total, f.formatMoney(net))
      : null;
  },
  actions: MovementsActions,
};

export async function loader({ request }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const page = parsePage(params);

  const [events, instruments] = await Promise.all([
    new PrismaLedgerRepository().list(),
    new PrismaInstrumentRepository().list(),
  ]);

  const all = toMovementRows(events, instruments);
  const { items, info } = paginate(
    all,
    page,
    parsePageSize(params, request.headers.get("Cookie")),
  );

  return {
    rows: items,
    info,
    net: netCashFlow(all),
  };
}

export default function Movements({ loaderData }: Route.ComponentProps) {
  const t = useCopy();
  const { rows, info } = loaderData;
  const navigation = useNavigation();
  const busy = navigation.state === "loading";

  if (info.total === 0) {
    return (
      <EmptyState
        icon={Icon.movements}
        title={t.movements.emptyScreen.title}
        body={t.movements.emptyScreen.body}
      >
        <IngestModal variant="primary" size="md" />
      </EmptyState>
    );
  }

  return (
    <Section
      label={t.movements.title}
      className={`transition-opacity ${busy ? "opacity-60" : ""}`}
    >
      <MovementsTable rows={rows} info={info} />
      <Explainer tone="footnote">{t.movements.amountHint}</Explainer>
    </Section>
  );
}

export { ErrorBoundary } from "~/components/ui/ErrorBoundary";
