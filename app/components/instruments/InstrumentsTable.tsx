import { useRef, useState } from "react";
import { useFetcher } from "react-router";

import {
  exposureKindSchema,
  KINDS_NEEDING_LEAF,
  thesisSchema,
  type Thesis,
} from "~/core/domain";
import {
  DASH,
  exposureKindLabel,
  type InstrumentListItem,
  terInputMatches,
  terToPercentInput,
  useCopy,
  useFormat,
} from "~/lib";

import { IngestModal } from "../ingest/IngestModal";
import { Checkbox } from "../ui/Checkbox";
import { EmptyState } from "../ui/EmptyState";
import { Icon } from "../ui/icons";
import { InstrumentMark } from "../ui/InstrumentMark";
import { Modal } from "../ui/Modal";
import { HoldingsUpload } from "./HoldingsUpload";
import { SymbolPanel } from "./SymbolPanel";
import { Button } from "../ui/Button";
import { Select } from "../ui/Select";
import {
  TABLE_CELLS,
  TABLE_DIVIDER,
  TABLE_HEAD,
  TABLE_SCROLL,
} from "../ui/table";

const KINDS = exposureKindSchema.options;
const THESES = thesisSchema.options;
const GRID =
  "grid-cols-[minmax(0,1.5fr)_132px_164px_120px_84px_144px_176px_minmax(0,170px)_112px] items-center gap-2";

export function InstrumentsTable({ items }: { items: InstrumentListItem[] }) {
  const copy = useCopy().instruments;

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
    <div className={TABLE_SCROLL}>
      <div className="min-w-7xl">
        <div className={`${TABLE_HEAD} ${GRID}`}>
          <span>{copy.columns.instrument}</span>
          <span>{copy.columns.symbol}</span>
          <span>{copy.columns.exposure}</span>
          <span>{copy.columns.leaf}</span>
          <span>{copy.columns.ter}</span>
          <span title={copy.thesisHint}>{copy.columns.thesis}</span>
          <span>{copy.columns.hedged}</span>
          <span>{copy.columns.composition}</span>
          <span className="text-right">{copy.columns.held}</span>
        </div>
        <ul>
          {items.map((item) => (
            <InstrumentRow key={item.id} item={item} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function InstrumentRow({ item }: { item: InstrumentListItem }) {
  const { formatMoney } = useFormat();
  const allCopy = useCopy();
  const { instruments: copy, labels } = allCopy;
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();

  const [kind, setKind] = useState<string>(item.exposureKind ?? "");
  const [leaf, setLeaf] = useState<string>(item.exposureLeafId ?? "");
  const [ter, setTer] = useState<string>(terToPercentInput(item.ter));
  const [hedged, setHedged] = useState<boolean>(item.hedgedToBase);
  const [thesis, setThesis] = useState<Thesis>(item.thesis);
  const [uploading, setUploading] = useState(false);
  const composition = useRef<HTMLDialogElement>(null);
  const [mapping, setMapping] = useState(false);

  const needsLeaf = KINDS_NEEDING_LEAF.some((k) => k === kind);
  const dirty =
    kind !== (item.exposureKind ?? "") ||
    leaf !== (item.exposureLeafId ?? "") ||
    !terInputMatches(ter, item.ter) ||
    hedged !== item.hedgedToBase ||
    thesis !== item.thesis;
  const busy = fetcher.state !== "idle";
  const saved = fetcher.data?.ok === true && !dirty;
  const error = fetcher.data?.ok === false ? fetcher.data.error : undefined;
  const canImport = item.exposureKind === "EQUITY_FUND";
  const hasTer = item.type === "ETF";

  return (
    <li className={TABLE_DIVIDER}>
      <div className={`${TABLE_CELLS} ${GRID} min-h-16 text-[13px]`}>
        <div className="flex min-w-0 items-center gap-3">
          <InstrumentMark instrument={item} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[14px] text-text">{item.name}</span>
            <span className="flex min-w-0 items-center gap-2 text-[12px] text-muted">
              <span className="truncate font-mono">{item.id}</span>
              {item.isClosed && (
                <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px]">
                  {copy.closed}
                </span>
              )}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMapping((v) => !v)}
          aria-expanded={mapping}
          className="flex h-9 min-w-0 items-center gap-1.5 rounded-full border border-border px-3 text-left text-[13px] transition-colors hover:bg-surface-2"
        >
          <Icon.chevronDown
            size={14}
            className={`shrink-0 text-muted transition-transform ${mapping ? "" : "-rotate-90"}`}
          />
          {item.quoteSymbol ? (
            <span className="truncate font-mono">{item.quoteSymbol}</span>
          ) : (
            <span className="truncate text-muted">{copy.noSymbol}</span>
          )}
        </button>

        <fetcher.Form method="post" className="contents">
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="intent" value="exposure" />

          <input type="hidden" name="exposureKind" value={kind} />
          <Select
            label={copy.columns.exposure}
            value={kind}
            onChange={setKind}
            options={[
              {
                value: "",
                label:
                  item.exposure.source === "derived" && item.exposure.kind
                    ? copy.autoOption(
                        exposureKindLabel(allCopy, item.exposure.kind),
                      )
                    : labels.exposureKindFallback,
              },
              ...KINDS.map((k) => ({
                value: k,
                label: exposureKindLabel(allCopy, k),
              })),
            ]}
            className="w-full"
          />

          <input
            name="exposureLeafId"
            value={leaf}
            onChange={(e) => setLeaf(e.target.value)}
            disabled={!needsLeaf}
            required={needsLeaf}
            aria-label={copy.columns.leaf}
            placeholder={needsLeaf ? copy.leafPlaceholder : DASH}
            className="h-9 w-full rounded-full border border-border bg-transparent px-3 text-[13px] outline-none focus:border-muted disabled:opacity-40"
          />

          {hasTer ? (
            <input
              name="ter"
              value={ter}
              onChange={(e) => setTer(e.target.value)}
              inputMode="decimal"
              aria-label={copy.columns.ter}
              className="h-9 w-full rounded-full border border-border bg-transparent px-3 text-right font-mono text-[13px] outline-none focus:border-muted"
            />
          ) : (
            <span className="text-right text-[13px] text-muted">
              <input type="hidden" name="ter" value={ter} />
              {DASH}
            </span>
          )}

          <input type="hidden" name="thesis" value={thesis} />
          <Select
            label={copy.columns.thesis}
            value={thesis}
            onChange={(value) => setThesis(value as Thesis)}
            options={THESES.map((t) => ({
              value: t,
              label: labels.thesis[t],
              desc: labels.thesisDescription[t],
            }))}
            className="w-full"
          />

          <div className="flex items-center gap-2">
            <Checkbox
              name="hedgedToBase"
              checked={hedged}
              onChange={setHedged}
              className="px-3"
            >
              {copy.hedgedShort}
            </Checkbox>
            <Button type="submit" size="sm" disabled={!dirty || busy}>
              {busy ? copy.saving : saved ? copy.saved : copy.save}
            </Button>
          </div>
        </fetcher.Form>

        <div className="min-w-0 text-[12px]">
          {error ? (
            <span className="text-negative">{error}</span>
          ) : canImport ? (
            <Composition
              item={item}
              onOpen={() => {
                setUploading(true);
                composition.current?.showModal();
              }}
            />
          ) : (
            <span
              className={
                item.resolvesTo?.kind === "UNRESOLVED" ? "text-muted" : ""
              }
            >
              {item.resolvesTo
                ? copy.resolves[item.resolvesTo.kind](item.resolvesTo.id)
                : DASH}
            </span>
          )}
        </div>

        <span className="text-right font-mono text-[13px] text-muted">
          {item.value === null ? DASH : formatMoney(item.value)}
        </span>
      </div>

      {item.noDailyHistory && !mapping && (
        <p className="pb-3 text-[12px] text-body">
          {item.type === "CRYPTO"
            ? copy.noDailyHistoryCrypto(item.id)
            : copy.noDailyHistory}
        </p>
      )}

      {item.obsoleteVenues && (
        <p className="pb-3 text-[12px] text-body">{copy.obsoleteVenues}</p>
      )}

      {mapping && <SymbolPanel item={item} />}

      <Modal
        ref={composition}
        title={allCopy.holdings.import}
        description={`${item.name} · ${item.id}`}
        width="lg"
        onClose={() => setUploading(false)}
      >
        {uploading && (
          <HoldingsUpload
            instrumentId={item.id}
            onDone={() => composition.current?.close()}
          />
        )}
      </Modal>
    </li>
  );
}

function Composition({
  item,
  onOpen,
}: {
  item: InstrumentListItem;
  onOpen: () => void;
}) {
  const { formatCalendarDate, formatPercent } = useFormat();
  const copy = useCopy().holdings;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="flex h-9 w-full items-center gap-1.5 rounded-full px-3 text-left transition-colors hover:bg-surface-2"
    >
      {item.holdingsCount > 0 ? (
        <>
          <span className="truncate">
            {copy.summary(
              item.holdingsCount,
              formatPercent(item.holdingsCovered ?? "0"),
            )}
          </span>
          {item.holdingsAsOf && (
            <span className="shrink-0 font-mono text-[11px] text-muted">
              {formatCalendarDate(item.holdingsAsOf)}
            </span>
          )}
        </>
      ) : (
        <>
          <Icon.upload size={15} className="shrink-0 text-muted" />
          <span className="text-muted">{copy.import}</span>
        </>
      )}
    </button>
  );
}
