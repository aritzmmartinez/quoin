import { useState } from "react";
import { useRevalidator } from "react-router";

import type { HistoryRange } from "~/core/ports";
import { quoteSourceOf } from "~/core/prices";

import {
  type InstrumentListItem,
  lostHistoryBefore,
  rangeSince,
  type RateConflict,
  seriesAfterReplace,
  useCopy,
  useFormat,
} from "~/lib";
import { postIngest } from "../ingest/api";
import { RateConflicts } from "../RateConflicts";
import { HistoryRangeSelect } from "../ingest/HistoryRangeSelect";
import { SymbolMapper } from "../ingest/SymbolMapper";
import { Button } from "../ui/Button";

const SOURCE = { YAHOO: "Yahoo", KRAKEN: "Kraken" } as const;

type Result =
  | {
      ok: true;
      text: string;
      note: string | null;
      rateConflicts: RateConflict[];
    }
  | { ok: false; text: string };

export function SymbolPanel({ item }: { item: InstrumentListItem }) {
  const t = useCopy();
  const copy = t.instruments.history;
  const { formatInstant, formatQuantity } = useFormat();
  const revalidator = useRevalidator();

  const earliest = item.historyStart ? new Date(item.historyStart) : null;
  const [range, setRange] = useState<HistoryRange>(() =>
    rangeSince(earliest, new Date()),
  );
  const [pending, setPending] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const lost = lostHistoryBefore(range, earliest, new Date());
  const hasHistory = item.historyStart !== null;

  async function replace(symbol: string): Promise<string | null> {
    setBusy(true);
    setResult(null);
    const response = await postIngest(t, {
      intent: "replace",
      instrumentId: item.id,
      symbol,
      range,
    });
    setBusy(false);
    setPending(null);
    if (!response.ok) {
      setResult({ ok: false, text: response.error });
      return response.error;
    }
    if (response.step === "replace") {
      const series = seriesAfterReplace(
        { count: item.historyCount, start: item.historyStart },
        response,
      );
      const done = copy.done(response.written, formatInstant(response.first));
      setResult({
        ok: true,
        text:
          series.count === response.written
            ? done
            : `${done} ${copy.total(series.count, formatInstant(series.start))}`,
        note: response.live ? null : copy.noLive,
        rateConflicts: response.rateConflicts,
      });
      void revalidator.revalidate();
    }
    return null;
  }

  async function onSave(symbol: string): Promise<string | null> {
    if (!item.quoteSymbol && !hasHistory) return replace(symbol);
    setResult(null);
    setPending(symbol);
    return null;
  }

  return (
    <div className="flex flex-col gap-3 text-[13px]">
      <SymbolMapper
        wide
        instrumentId={item.id}
        stored={item.quoteSymbol}
        cryptoCode={item.type === "CRYPTO" ? item.id : null}
        saveLabel={item.quoteSymbol ? copy.change : copy.assign}
        disabled={busy || pending !== null}
        onSave={onSave}
        onVerify={() => setResult(null)}
      />

      {item.quoteSymbol && (
        <p className="text-[12px] text-muted">
          {copy.source(
            SOURCE[quoteSourceOf(item.quoteSymbol)],
            formatQuantity(String(item.historyCount)),
            item.historyStart ? formatInstant(item.historyStart) : null,
          )}{" "}
          ·{" "}
          <button
            type="button"
            disabled={busy || pending !== null}
            onClick={() => {
              setResult(null);
              setPending(item.quoteSymbol);
            }}
            className="underline underline-offset-2 transition-colors hover:text-text disabled:opacity-40"
          >
            {copy.rebuildOne}
          </button>
        </p>
      )}

      <HistoryRangeSelect
        value={range}
        onChange={setRange}
        disabled={busy || pending !== null}
      />

      <p className="text-[12px] text-muted">{t.ingest.map.warning}</p>

      {pending && (
        <div className="rounded-[14px] border border-border bg-surface px-4 py-3">
          <p>{copy.confirmReplace(pending)}</p>
          {lost && earliest && pending !== item.quoteSymbol && (
            <p className="mt-1 text-negative">
              {copy.lost(
                formatInstant(lost.toISOString()),
                formatInstant(earliest.toISOString()),
              )}
            </p>
          )}
          <div className="mt-2 flex items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => void replace(pending)}
              disabled={busy}
            >
              {busy ? copy.running : copy.confirm}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setPending(null)}
              disabled={busy}
            >
              {copy.cancel}
            </Button>
          </div>
        </div>
      )}

      {busy && !pending && <p className="text-muted">{copy.running}</p>}
      {result && (
        <p className={result.ok ? "text-muted" : "text-negative"}>
          {result.text}
          {result.ok && result.note ? ` ${result.note}` : ""}
        </p>
      )}
      {result?.ok && (
        <RateConflicts conflicts={result.rateConflicts} className="" />
      )}
    </div>
  );
}
