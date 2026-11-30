import {
  nothingToImport,
  operationsToWrite,
} from "~/adapters/ingestion/ingest";
import { importAction, useCopy, type IngestPreview } from "~/lib";
import { RateConflicts } from "../RateConflicts";
import { Button } from "../ui/Button";
import { FileDropzone } from "../ui/FileDropzone";
import { SummaryList } from "./SummaryList";
import { Icon } from "../ui/icons";

export function FileStep({
  fileName,
  preview,
  imported,
  busy,
  onFile,
  onConfirm,
  onReset,
}: {
  fileName: string | null;
  preview: IngestPreview | null;
  imported: boolean;
  busy: boolean;
  onFile: (file: File) => void;
  onConfirm: () => void;
  onReset: () => void;
}) {
  const t = useCopy();
  const copy = t.ingest;
  const newCount = preview ? operationsToWrite(preview.summary) : 0;
  const action = preview ? importAction(preview.summary) : "nothing";
  const canImport = action !== "nothing";

  if (preview === null) {
    return (
      <>
        <FileDropzone
          accept=".csv,text/csv"
          label={copy.drop}
          hint={copy.dropHint}
          fileName={fileName}
          disabled={busy}
          onFile={onFile}
        />
        <p className="mt-2 text-[11px] text-muted">{copy.volatile}</p>
      </>
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center gap-4 rounded-[18px] bg-surface-2 p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-tile border border-border bg-surface text-body">
          <Icon.csvFile size={22} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate font-mono text-[14px] text-text">
            {fileName}
          </span>
          <span className="text-[12px] leading-none text-muted">
            {copy.detected(copy.brokerLabel(preview.broker))}
          </span>
        </div>
        <Button size="sm" onClick={onReset} disabled={busy || imported}>
          {copy.change}
        </Button>
      </div>

      <SummaryList
        broker={preview.broker}
        summary={preview.summary}
        pendingPrice
      />

      <RateConflicts
        conflicts={preview.rateConflicts}
        title={copy.rateConflict.title}
      />

      {!canImport ? (
        <p className="mt-3 text-[12px] text-muted">
          {nothingToImport(preview.summary) === "already-stored"
            ? copy.nothingNew
            : copy.nothingToSave}
        </p>
      ) : (
        <p className="mt-3 text-[12px] text-muted">{copy.appliesNow}</p>
      )}

      <div className="mt-4">
        <Button
          variant="primary"
          onClick={onConfirm}
          disabled={busy || imported || !canImport}
        >
          {busy
            ? copy.importing
            : action === "value-unpriced"
              ? copy.confirmPending
              : copy.confirmCount(newCount)}
        </Button>
      </div>
    </>
  );
}
