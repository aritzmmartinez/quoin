import { useEffect, useRef, useState } from "react";

import type { ImportSummary } from "~/adapters/ingestion";
import { CsvFileError, decodeCsv } from "~/adapters/ingestion/decode";
import { operationsToWrite } from "~/adapters/ingestion/ingest";
import type {
  IngestPreview,
  PendingMapping,
  PriceFillResult,
} from "~/lib/ingest";

import {
  earliestUnpriced,
  fileErrorMessage,
  mergeRetry,
  retryAfterFill,
  rangeSince,
  unpricedNeedMapping,
  useCopy,
  useFormat,
} from "~/lib";
import { postIngest } from "./api";
import { DoneStep } from "./DoneStep";
import { FileStep } from "./FileStep";
import { MappingStep } from "./MappingStep";
import { PricesStep } from "./PricesStep";
import { Icon } from "../ui/icons";
import { STAGES, StepNav, type Stage } from "./StepNav";
import { StepperNav } from "./StepperNav";

interface Loaded {
  name: string;
  csv: string;
}

export interface IngestStatus {
  imported: boolean;
  atDone: boolean;
  importedCount: number;
}

export function IngestStepper({
  onFinish,
  onStatusChange,
  initialFile,
}: {
  onFinish: () => void;
  onStatusChange?: (status: IngestStatus) => void;
  initialFile?: File;
}) {
  const t = useCopy();
  const f = useFormat();
  const copy = t.ingest;

  const [stage, setStage] = useState<Stage>("file");
  const [reached, setReached] = useState<Stage>("file");
  const [file, setFile] = useState<Loaded | null>(null);
  const [preview, setPreview] = useState<IngestPreview | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [pending, setPending] = useState<PendingMapping[]>([]);
  const [mapped, setMapped] = useState<Record<string, string>>({});
  const [fill, setFill] = useState<PriceFillResult | null>(null);
  const [retryIds, setRetryIds] = useState<string[]>([]);
  const [recovered, setRecovered] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function go(next: Stage): void {
    setStage(next);
    if (STAGES.indexOf(next) > STAGES.indexOf(reached)) setReached(next);
  }

  useEffect(() => {
    onStatusChange?.({
      imported: summary !== null,
      atDone: stage === "done",
      importedCount: summary ? operationsToWrite(summary) : 0,
    });
  }, [summary, stage, onStatusChange]);

  async function read(dropped: File): Promise<void> {
    setError(null);
    setBusy(copy.analysing);
    let csv: string;
    try {
      csv = decodeCsv(await dropped.arrayBuffer());
    } catch (error) {
      setBusy(null);
      setError(
        error instanceof CsvFileError
          ? fileErrorMessage(t, f, null, error)
          : copy.unreadable,
      );
      return;
    }

    setFile({ name: dropped.name, csv });
    const response = await postIngest(t, { intent: "preview", csv });
    setBusy(null);

    if (!response.ok) {
      setError(response.error);
      return;
    }
    if (response.step === "preview") {
      setPreview({
        broker: response.broker,
        summary: response.summary,
        rateConflicts: response.rateConflicts,
      });
    }
  }
  const started = useRef(false);
  useEffect(() => {
    if (initialFile === undefined || started.current) return;
    started.current = true;
    void read(initialFile);
  }, [initialFile]);

  async function commit(): Promise<void> {
    if (!file) return;
    setError(null);
    setBusy(copy.importing);
    const response = await postIngest(t, { intent: "commit", csv: file.csv });
    setBusy(null);

    if (!response.ok) {
      setError(response.error);
      return;
    }
    if (response.step !== "commit") return;

    setSummary(response.summary);
    setPending(response.pending);
    setRetryIds(response.retryIds);
    go(response.pending.length === 0 ? "prices" : "mapping");
  }

  async function retryUnpriced(first: ImportSummary): Promise<void> {
    if (!file) return;
    setBusy(copy.retrying);
    const response = await postIngest(t, { intent: "commit", csv: file.csv });
    setBusy(null);

    if (!response.ok) {
      setError(response.error);
      return;
    }
    if (response.step !== "commit") return;

    const merged = mergeRetry(first, response.summary);
    setSummary(merged.summary);
    setRecovered((count) => count + merged.recovered);
  }

  function reset(): void {
    setFile(null);
    setPreview(null);
    setError(null);
  }

  const mappedIds = Object.keys(mapped);
  const priceIds = [...new Set([...mappedIds, ...retryIds])];
  const unmapped = pending.length - mappedIds.length;
  const index = STAGES.indexOf(stage);

  const canGoBack = index > 0 || (preview !== null && summary === null);

  function previous(): void {
    if (index === 0) {
      reset();
      return;
    }
    setError(null);
    go(STAGES[index - 1]!);
  }

  function next(): void {
    setError(null);
    if (stage === "done") {
      onFinish();
      return;
    }
    if (stage === "prices") setFill(null);
    go(STAGES[index + 1]!);
  }

  return (
    <div className="flex flex-col gap-6">
      <StepNav
        stage={stage}
        reached={reached}
        onGo={go}
        disabled={busy !== null}
      />

      <div className="relative min-h-40">
        {stage === "file" && (
          <FileStep
            fileName={file?.name ?? null}
            preview={preview}
            imported={summary !== null}
            busy={busy !== null}
            onFile={(dropped) => void read(dropped)}
            onConfirm={() => void commit()}
            onReset={reset}
          />
        )}

        {stage === "mapping" && (
          <MappingStep
            pending={pending}
            mapped={mapped}
            onMapped={(instrumentId, symbol) =>
              setMapped((current) => ({ ...current, [instrumentId]: symbol }))
            }
          />
        )}

        {stage === "prices" && (
          <PricesStep
            instrumentIds={priceIds}
            initialRange={rangeSince(
              summary ? earliestUnpriced(summary) : null,
              new Date(),
            )}
            onDone={async (result) => {
              setFill(result);
              if (summary && retryAfterFill(summary, result)) {
                await retryUnpriced(summary);
              }
              go("done");
            }}
          />
        )}

        {stage === "done" && summary && preview && (
          <DoneStep
            broker={preview.broker}
            summary={summary}
            fill={fill}
            unmapped={unmapped}
            recovered={recovered}
            needsMapping={unpricedNeedMapping(summary, pending, mapped)}
          />
        )}

        {busy && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-[18px] bg-panel/85 text-[13px] text-muted">
            <Icon.loading size={16} className="animate-spin" />
            {busy}
          </div>
        )}
      </div>

      {error && <p className="text-[13px] text-negative">{error}</p>}

      <StepperNav
        onPrevious={previous}
        onNext={next}
        nextLabel={stage === "done" ? copy.finish : copy.next}
        canGoBack={canGoBack}
        canGoNext={stage !== "file" || summary !== null}
        disabled={busy !== null}
        primary={stage === "done"}
      />
    </div>
  );
}
