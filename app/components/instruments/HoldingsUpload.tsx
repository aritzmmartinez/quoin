import { useMemo, useState } from "react";
import { useFetcher } from "react-router";

import {
  HoldingsParseError,
  parseHoldingsCsv,
  shownIdentity,
  type ColumnMap,
  type ParsedHoldings,
} from "~/adapters/ingestion/holdings";
import { today } from "~/core/calendar";
import { holdingsSignature, useCopy, useFormat, useZones } from "~/lib";
import { Button } from "../ui/Button";
import { DatePicker } from "../ui/DatePicker";
import { FileDropzone } from "../ui/FileDropzone";
import { Select } from "../ui/Select";

type Override = Partial<Pick<ColumnMap, "identity" | "name" | "weight">>;

export interface StoredComposition {
  signature: string | null;
  asOf: string | null;
  asOfInferred: boolean;
}

export function HoldingsUpload({
  instrumentId,
  stored,
  onDone,
}: {
  instrumentId: string;
  stored: StoredComposition;
  onDone: () => void;
}) {
  const t = useCopy();
  const copy = t.holdings;
  const fetcher = useFetcher<{
    ok: boolean;
    error?: string;
    imported?: number;
  }>();

  const [csv, setCsv] = useState<string | null>(null);
  const [preview, setPreview] = useState<ParsedHoldings | null>(null);
  const [override, setOverride] = useState<Override>({});
  const [day, setDay] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { calendarZone } = useZones();

  function show(parsed: ParsedHoldings) {
    setPreview(parsed);
    setDay(parsed.asOf ?? "");
  }

  async function read(file: File, next: Override = {}) {
    try {
      const text = /\.xlsx$/i.test(file.name)
        ? (
            await import("~/adapters/ingestion/holdings/xlsx")
          ).xlsxToHoldingsCsv(await file.arrayBuffer())
        : await file.text();
      show(parseHoldingsCsv(text, next));
      setCsv(text);
      setError(null);
    } catch (e) {
      setPreview(null);
      setError(e instanceof HoldingsParseError ? e.message : copy.unreadable);
    }
  }

  function reparse(next: Override) {
    setOverride(next);
    if (csv === null) return;
    try {
      show(parseHoldingsCsv(csv, next));
      setError(null);
    } catch (e) {
      setError(e instanceof HoldingsParseError ? e.message : copy.unreadable);
    }
  }

  if (fetcher.data?.ok) {
    onDone();
  }

  return (
    <div className="flex flex-col gap-4">
      {preview === null ? (
        <FileDropzone
          accept=".csv,.xlsx,text/csv"
          label={copy.drop}
          hint={copy.dropHint}
          onFile={(file) => void read(file)}
        />
      ) : (
        <Preview
          preview={preview}
          stored={stored}
          day={day}
          onDay={(next) => {
            setDay(next);
            setError(
              next > today(calendarZone, new Date()) ? copy.futureDay : null,
            );
          }}
          override={override}
          onOverride={reparse}
          onReset={() => {
            setPreview(null);
            setCsv(null);
            setOverride({});
          }}
          busy={fetcher.state !== "idle"}
          onConfirm={() =>
            fetcher.submit(
              {
                intent: "holdings",
                id: instrumentId,
                csv: csv ?? "",
                asOf: day,
                ...override,
              },
              { method: "post", encType: "application/x-www-form-urlencoded" },
            )
          }
        />
      )}

      {(error ?? fetcher.data?.error) && (
        <p className="text-[13px] text-negative">
          {error ?? fetcher.data?.error}
        </p>
      )}
    </div>
  );
}

function Preview({
  preview,
  stored,
  day,
  onDay,
  override,
  onOverride,
  onReset,
  onConfirm,
  busy,
}: {
  preview: ParsedHoldings;
  stored: StoredComposition;
  day: string;
  onDay: (day: string) => void;
  override: Override;
  onOverride: (next: Override) => void;
  onReset: () => void;
  onConfirm: () => void;
  busy: boolean;
}) {
  const { formatCalendarDate, formatPercent } = useFormat();
  const t = useCopy();
  const copy = t.holdings;
  const residual = Number(preview.residual);
  const [correcting, setCorrecting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("");

  const needle = filter.trim().toLowerCase();
  const matching =
    needle === ""
      ? preview.holdings
      : preview.holdings.filter(
          (h) =>
            h.name.toLowerCase().includes(needle) ||
            shownIdentity(h.identity).toLowerCase().includes(needle),
        );
  const shown = expanded || needle !== "" ? matching : matching.slice(0, 12);
  const signature = useMemo(
    () => holdingsSignature(preview.holdings),
    [preview.holdings],
  );
  const identical = stored.signature === signature;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px]">
        <span>
          <strong className="tabular-nums">{preview.holdings.length}</strong>{" "}
          {copy.leaves}
        </span>
        <span className="text-muted">
          {copy.covered}{" "}
          <span className="tabular-nums text-text">
            {formatPercent(preview.covered)}
          </span>
        </span>
        <span className="text-muted">
          {copy.residual}{" "}
          <span className="tabular-nums text-text">
            {formatPercent(preview.residual)}
          </span>
        </span>
        {preview.foldedRows > 0 && (
          <span className="text-muted">{copy.folded(preview.foldedRows)}</span>
        )}
      </div>

      <div className="mb-3 flex flex-col gap-1 text-[12px]">
        <DatePicker
          key={preview.asOf ?? ""}
          name="asOf"
          label={copy.asOf}
          defaultValue={preview.asOf ?? ""}
          onChange={onDay}
          className="max-w-56"
        />
        {day === "" && (
          <p className="text-muted">
            {copy.asOfUnconfirmed}
            {preview.asOfHint && ` ${copy.asOfAmbiguous(preview.asOfHint)}`}
          </p>
        )}
        {identical && stored.asOf && (
          <p className="text-muted">
            {copy.identical(formatCalendarDate(stored.asOf))}{" "}
            {day === "" || (day === stored.asOf && !stored.asOfInferred)
              ? copy.identicalNothing
              : copy.identicalDateOnly}
          </p>
        )}
      </div>

      {preview.qualifier && (
        <p className="mb-3 text-[12px] text-muted">
          {copy.qualifier(preview.qualifier)}
        </p>
      )}

      {residual < 0 && (
        <p className="mb-3 text-[12px] text-muted">{copy.negativeResidual}</p>
      )}

      {correcting ? (
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <ColumnSelect
            label={copy.columns.identity}
            value={override.identity ?? preview.columns.identity}
            headers={preview.headers}
            onChange={(v) => onOverride({ ...override, identity: v })}
            note={preview.columns.identityKind}
          />
          <ColumnSelect
            label={copy.columns.name}
            value={override.name ?? preview.columns.name}
            headers={preview.headers}
            onChange={(v) => onOverride({ ...override, name: v })}
          />
          <ColumnSelect
            label={copy.columns.weight}
            value={override.weight ?? preview.columns.weight}
            headers={preview.headers}
            onChange={(v) => onOverride({ ...override, weight: v })}
          />
        </div>
      ) : (
        <p className="mb-3 text-[12px] text-muted">
          {copy.detected}:{" "}
          <span className="font-mono text-text">
            {preview.columns.identity}
          </span>
          {" · "}
          <span className="font-mono text-text">{preview.columns.name}</span>
          {" · "}
          <span className="font-mono text-text">{preview.columns.weight}</span>
          <button
            type="button"
            onClick={() => setCorrecting(true)}
            className="ml-2 underline transition-colors hover:text-text"
          >
            {copy.correct}
          </button>
        </p>
      )}

      {(expanded || preview.holdings.length > 12) && (
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={copy.filter}
          aria-label={copy.filter}
          className="mb-2 h-9 w-full rounded-full border border-border bg-transparent px-4 text-[13px] outline-none focus:border-muted"
        />
      )}

      <ul
        className={`mb-2 overflow-y-auto rounded-[18px] border border-border-subtle ${
          expanded || needle !== "" ? "max-h-80" : "max-h-40"
        }`}
      >
        {shown.length === 0 && (
          <li className="px-3 py-3 text-center text-[12px] text-muted">
            {copy.noMatches}
          </li>
        )}
        {shown.map((h) => (
          <li
            key={h.identity}
            className="flex items-center gap-3 border-b border-border-subtle px-4 py-2 text-[13px] last:border-b-0"
          >
            <span className="w-32 shrink-0 truncate font-mono text-[11px] text-muted">
              {shownIdentity(h.identity)}
            </span>
            <span className="flex-1 truncate">{h.name}</span>
            <span className="font-mono">
              {formatPercent(h.weight, 2, { floorNonZero: true })}
            </span>
          </li>
        ))}
      </ul>
      <p className="mb-3 flex items-center gap-2 text-[11px] text-muted">
        {needle !== "" ? (
          <span>{copy.showing(shown.length, preview.holdings.length)}</span>
        ) : (
          <>
            {preview.holdings.length > shown.length && (
              <span>{copy.showing(shown.length, preview.holdings.length)}</span>
            )}
            {preview.holdings.length > 12 && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="underline transition-colors hover:text-text"
              >
                {expanded
                  ? copy.showLess
                  : copy.showAll(preview.holdings.length)}
              </button>
            )}
          </>
        )}
      </p>

      <div className="flex items-center gap-2">
        <Button variant="primary" onClick={onConfirm} disabled={busy}>
          {busy ? copy.importing : copy.confirm}
        </Button>
        <Button variant="ghost" onClick={onReset}>
          {copy.cancel}
        </Button>
        <span className="text-[12px] text-muted">{copy.replaces}</span>
      </div>
    </div>
  );
}

function ColumnSelect({
  label,
  value,
  headers,
  onChange,
  note,
}: {
  label: string;
  value: string;
  headers: string[];
  onChange: (value: string) => void;
  note?: string;
}) {
  return (
    <div>
      <span aria-hidden className="mb-1 block text-[11px] text-muted">
        {label}
        {note && <span className="ml-1 font-mono">({note})</span>}
      </span>
      <Select
        label={label}
        value={value}
        onChange={onChange}
        options={headers.map((h) => ({ value: h, label: h }))}
        className="w-full"
      />
    </div>
  );
}
