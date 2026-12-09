import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useFetcher } from "react-router";

import {
  exposureKindSchema,
  KINDS_NEEDING_LEAF,
  thesisSchema,
  type Thesis,
} from "~/core/domain";
import {
  exposureKindLabel,
  type InstrumentListItem,
  terInputMatches,
  terToPercentInput,
  useCopy,
  useFormat,
} from "~/lib";

import { Button } from "../ui/Button";
import { InstrumentMark } from "../ui/InstrumentMark";
import { Modal, ModalActions } from "../ui/Modal";
import { SegmentedButtons } from "../ui/Segmented";
import { Select } from "../ui/Select";
import { Switch } from "../ui/Switch";
import { HoldingsUpload } from "./HoldingsUpload";
import { SymbolPanel } from "./SymbolPanel";

const KINDS = exposureKindSchema.options;
const THESES = thesisSchema.options;
const FIELD =
  "h-11 w-full rounded-full border border-border bg-transparent px-4 text-[14px] outline-none focus:border-muted";

export function InstrumentEditor({
  item,
  onClose,
}: {
  item: InstrumentListItem;
  onClose: () => void;
}) {
  const { formatMoney } = useFormat();
  const t = useCopy();
  const copy = t.instruments;
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const own = useRef<HTMLDialogElement | null>(null);
  const formId = `instrument-edit-${item.id}`;

  const [kind, setKind] = useState<string>(item.exposureKind ?? "");
  const [leaf, setLeaf] = useState<string>(item.exposureLeafId ?? "");
  const [ter, setTer] = useState<string>(terToPercentInput(item.ter));
  const [hedged, setHedged] = useState<boolean>(item.hedgedToBase);
  const [thesis, setThesis] = useState<Thesis | "">(item.thesis ?? "");
  const [uploading, setUploading] = useState(false);

  const needsLeaf = KINDS_NEEDING_LEAF.some((k) => k === kind);
  const dirty =
    kind !== (item.exposureKind ?? "") ||
    leaf !== (item.exposureLeafId ?? "") ||
    !terInputMatches(ter, item.ter) ||
    hedged !== item.hedgedToBase ||
    thesis !== (item.thesis ?? "");
  const busy = fetcher.state !== "idle";
  const error = fetcher.data?.ok === false ? fetcher.data.error : undefined;

  useEffect(() => {
    own.current?.showModal();
  }, []);

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.ok) own.current?.close();
  }, [fetcher.state, fetcher.data]);

  const close = () => own.current?.close();

  return (
    <Modal
      ref={own}
      variant="side"
      title={copy.edit.title(item.name)}
      description={`${item.id} · ${t.labels.instrumentType[item.type]}${
        item.value === null ? "" : ` · ${formatMoney(item.value)}`
      }`}
      icon={<InstrumentMark instrument={item} size="lg" />}
      onClose={onClose}
      footer={
        <>
          <Link
            to={`/instrument/${encodeURIComponent(item.id)}`}
            className="text-[13px] text-muted transition-colors hover:text-text"
          >
            {copy.edit.openPage}
          </Link>
          <ModalActions>
            <Button onClick={close}>{copy.edit.cancel}</Button>
            <Button
              type="submit"
              form={formId}
              variant="primary"
              disabled={!dirty || busy}
            >
              {busy ? copy.saving : copy.save}
            </Button>
          </ModalActions>
        </>
      }
    >
      <div className="flex flex-col">
        <Field label={copy.history.title} first>
          <SymbolPanel item={item} />
          {item.noDailyHistory && (
            <p className="text-[12px] text-body">
              {item.type === "CRYPTO"
                ? copy.noDailyHistoryCrypto(item.id)
                : copy.noDailyHistory}
            </p>
          )}
        </Field>

        <fetcher.Form method="post" id={formId} className="contents">
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="intent" value="exposure" />
          <input type="hidden" name="exposureKind" value={kind} />
          <input type="hidden" name="thesis" value={thesis} />
          {hedged && <input type="hidden" name="hedgedToBase" value="1" />}

          <Field label={copy.edit.category} hint={copy.edit.categoryHint}>
            <Select
              label={copy.edit.category}
              value={kind}
              onChange={setKind}
              options={[
                {
                  value: "",
                  label:
                    item.exposure.source === "derived" && item.exposure.kind
                      ? copy.autoOption(
                          exposureKindLabel(t, item.exposure.kind),
                        )
                      : t.labels.exposureKindFallback,
                },
                ...KINDS.map((k) => ({
                  value: k,
                  label: exposureKindLabel(t, k),
                })),
              ]}
              className="w-full"
            />
            {needsLeaf && (
              <input
                name="exposureLeafId"
                value={leaf}
                onChange={(e) => setLeaf(e.target.value)}
                required
                aria-label={copy.edit.leaf}
                placeholder={copy.leafPlaceholder}
                className={`${FIELD} font-mono`}
              />
            )}
          </Field>

          {item.type === "ETF" ? (
            <Field label={copy.edit.ter} hint={copy.edit.terHint}>
              <label className="flex h-11 w-40 items-center gap-2 rounded-full border border-border px-4 focus-within:border-muted">
                <input
                  name="ter"
                  value={ter}
                  onChange={(e) => setTer(e.target.value)}
                  inputMode="decimal"
                  aria-label={copy.edit.ter}
                  className="min-w-0 flex-1 bg-transparent text-right font-mono text-[14px] outline-none"
                />
                <span className="text-muted">%</span>
              </label>
            </Field>
          ) : (
            <input type="hidden" name="ter" value={ter} />
          )}

          <Field label={copy.edit.thesis}>
            <SegmentedButtons<Thesis | "">
              className="self-start"
              label={copy.edit.thesis}
              value={thesis}
              onSelect={setThesis}
              segments={[
                ...THESES.map((value) => ({
                  key: value,
                  label: t.labels.thesis[value],
                  hint: t.labels.thesisDescription[value],
                })),
                {
                  key: "",
                  label: t.labels.thesisNone,
                  hint: t.labels.thesisNoneDescription,
                },
              ]}
            />
          </Field>

          <Field
            label={copy.edit.hedged}
            hint={hedged ? copy.edit.hedgedYes : copy.edit.hedgedNo}
          >
            <div>
              <Switch checked={hedged} onChange={setHedged}>
                <span className="sr-only">{copy.edit.hedged}: </span>
                {hedged ? copy.edit.hedgedOn : copy.edit.hedgedOff}
              </Switch>
            </div>
          </Field>
        </fetcher.Form>

        {item.exposureKind === "EQUITY_FUND" && (
          <Field label={copy.edit.composition}>
            <Composition
              item={item}
              open={uploading}
              onToggle={() => setUploading((v) => !v)}
            />
            {item.obsoleteVenues && (
              <p className="text-[12px] text-body">{copy.obsoleteVenues}</p>
            )}
            {uploading && (
              <HoldingsUpload
                instrumentId={item.id}
                stored={{
                  signature: item.holdingsSignature,
                  asOf: item.holdingsAsOf,
                  asOfInferred: item.holdingsAsOfInferred,
                }}
                onDone={() => setUploading(false)}
              />
            )}
          </Field>
        )}

        {error && (
          <p role="alert" className="pt-4 text-[13px] text-negative">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

function Field({
  label,
  hint,
  first = false,
  children,
}: {
  label: string;
  hint?: string;
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex flex-col gap-2.5 py-4 ${first ? "pt-0" : "border-t border-border-subtle"}`}
    >
      <span className="text-[14px] text-text">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-muted">{hint}</span>}
    </div>
  );
}

function Composition({
  item,
  open,
  onToggle,
}: {
  item: InstrumentListItem;
  open: boolean;
  onToggle: () => void;
}) {
  const { formatCalendarDate, formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.holdings;

  return (
    <div className="flex items-center justify-between gap-4">
      <span className="flex min-w-0 flex-col gap-0.5 text-[13px]">
        {item.holdingsCount > 0 ? (
          <>
            <span className="text-body">
              {copy.summary(
                item.holdingsCount,
                formatPercent(item.holdingsCovered ?? "0"),
              )}
            </span>
            {item.holdingsAsOf && (
              <span className="font-mono text-[12px] text-muted">
                {formatCalendarDate(item.holdingsAsOf)}
              </span>
            )}
          </>
        ) : (
          <span className="text-muted">
            {t.instruments.pending.noComposition.label}
          </span>
        )}
      </span>
      <Button size="sm" onClick={onToggle} aria-expanded={open}>
        {item.holdingsCount > 0 ? t.instruments.edit.replace : copy.import}
      </Button>
    </div>
  );
}
