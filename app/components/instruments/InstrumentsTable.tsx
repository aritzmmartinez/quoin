import { quoteSourceOf } from "~/core/prices";
import {
  DASH,
  exposureKindLabel,
  type InstrumentListItem,
  pendingOf,
  useCopy,
  useFormat,
} from "~/lib";

import { Icon } from "../ui/icons";
import { InstrumentMark } from "../ui/InstrumentMark";
import {
  TABLE_AFTER_NUM,
  TABLE_CELLS,
  TABLE_DIVIDER,
  TABLE_HEAD,
  TABLE_HOVER,
  TABLE_NUM,
  TABLE_SCROLL,
} from "../ui/table";

const GRID =
  "grid-cols-[minmax(180px,1.6fr)_minmax(88px,1fr)_minmax(112px,1fr)_64px_96px_minmax(112px,1fr)_104px_16px]";

const SOURCE = { YAHOO: "Yahoo", KRAKEN: "Kraken" } as const;

export function InstrumentsTable({
  items,
  onOpen,
}: {
  items: InstrumentListItem[];
  onOpen: (id: string) => void;
}) {
  const copy = useCopy().instruments;

  if (items.length === 0) {
    return <p className="py-10 text-[13px] text-muted">{copy.noMatch}</p>;
  }

  return (
    <div className={TABLE_SCROLL}>
      <div className="min-w-[936px]">
        <div className={`${TABLE_HEAD} ${GRID}`}>
          <span>{copy.columns.instrument}</span>
          <span>{copy.columns.symbol}</span>
          <span>{copy.edit.category}</span>
          <span className="text-right">{copy.edit.ter}</span>
          <span className={TABLE_AFTER_NUM}>{copy.columns.thesis}</span>
          <span>{copy.columns.status}</span>
          <span className="text-right">{copy.columns.held}</span>
          <span />
        </div>
        <ul>
          {items.map((item) => (
            <InstrumentRow key={item.id} item={item} onOpen={onOpen} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function InstrumentRow({
  item,
  onOpen,
}: {
  item: InstrumentListItem;
  onOpen: (id: string) => void;
}) {
  const { formatMoney, formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.instruments;
  const pending = pendingOf(item);
  const kind = item.exposure.kind;

  return (
    <li className={TABLE_DIVIDER}>
      <button
        type="button"
        onClick={() => onOpen(item.id)}
        aria-haspopup="dialog"
        aria-label={copy.openRow(item.name)}
        className={`group w-full text-left ${TABLE_CELLS} ${TABLE_HOVER} ${GRID}`}
      >
        <span className="flex min-w-0 items-center gap-3">
          <InstrumentMark instrument={item} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[14px] text-text">{item.name}</span>
            <span className="truncate text-[12px] text-muted">
              <span className="font-mono">{item.id}</span> ·{" "}
              {t.labels.instrumentType[item.type]}
            </span>
          </span>
        </span>

        <span className="flex min-w-0 flex-col gap-0.5">
          {item.quoteSymbol ? (
            <>
              <span className="truncate font-mono text-text">
                {item.quoteSymbol}
              </span>
              <span className="text-[12px] text-muted">
                {SOURCE[quoteSourceOf(item.quoteSymbol)]}
              </span>
            </>
          ) : (
            <span className="text-muted">{DASH}</span>
          )}
        </span>

        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={`truncate ${kind ? "text-body" : "text-muted"}`}>
            {kind === null
              ? t.labels.exposureKindFallback
              : item.exposure.source === "derived"
                ? copy.autoOption(exposureKindLabel(t, kind))
                : exposureKindLabel(t, kind)}
          </span>
          {item.exposureLeafId && (
            <span className="truncate font-mono text-[12px] text-muted">
              {item.exposureLeafId}
            </span>
          )}
        </span>

        <span className={`${TABLE_NUM} text-body`}>
          {item.ter === null ? DASH : formatPercent(item.ter, 2)}
        </span>

        <span className={`truncate text-body ${TABLE_AFTER_NUM}`}>
          {item.thesis === null ? DASH : t.labels.thesis[item.thesis]}
        </span>

        <span
          className={`truncate ${pending.length > 0 ? "text-text" : "text-muted"}`}
        >
          {item.isClosed
            ? copy.status.closed
            : pending.length === 0
              ? copy.status.complete
              : capitalise(
                  pending.map((kind) => copy.status[kind]).join(" · "),
                )}
        </span>

        <span className={`${TABLE_NUM} text-muted`}>
          {item.value === null ? DASH : formatMoney(item.value)}
        </span>

        <Icon.chevronRight
          size={16}
          className="text-faint transition-colors group-hover:text-text group-focus-visible:text-text"
        />
      </button>
    </li>
  );
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
