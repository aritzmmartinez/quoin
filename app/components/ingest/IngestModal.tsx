import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRevalidator } from "react-router";

import { useCopy } from "~/lib";
import { Button, type ButtonProps } from "../ui/Button";
import { asFocusable, returnFocus, type Focusable } from "../ui/focus-return";
import { Icon } from "../ui/icons";
import { Modal } from "../ui/Modal";
import { ingestRequestPending } from "./api";
import {
  focusAfterBounce,
  ingestCloseIntent,
  resolveClose,
  shouldBounceForcedClose,
} from "./close-guard";
import { IngestStepper, type IngestStatus } from "./IngestStepper";

const IDLE: IngestStatus = { imported: false, atDone: false, importedCount: 0 };

export function IngestModal({
  variant = "default",
  size = "sm",
  dropzone = false,
}: Pick<ButtonProps, "variant" | "size"> & { dropzone?: boolean }) {
  const t = useCopy();
  const dialog = useRef<HTMLDialogElement>(null);
  const revalidator = useRevalidator();
  const [run, setRun] = useState(0);
  const [status, setStatus] = useState<IngestStatus>(IDLE);
  const [confirmingClose, setConfirmingClose] = useState(false);
  const confirmId = `ingest-close-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const keepButton = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<Focusable | null>(null);
  const closeConfirmed = useRef(false);
  const [dropped, setDropped] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  const copy = t.ingest;

  useEffect(() => {
    if (confirmingClose) keepButton.current?.focus();
  }, [confirmingClose]);

  const keep = useCallback(() => {
    returnFocus(returnTo.current);
    setConfirmingClose(false);
  }, []);

  const onCloseAttempt = useCallback(() => {
    if (!confirmingClose) {
      returnTo.current = asFocusable(document.activeElement);
    }
    const intent = ingestCloseIntent({
      inFlight: ingestRequestPending(),
      imported: status.imported,
      atDone: status.atDone,
      confirming: confirmingClose,
    });
    return resolveClose(intent, {
      confirm: () => setConfirmingClose(true),
      keep,
    });
  }, [status.imported, status.atDone, confirmingClose, keep]);

  const trigger = (
    <Button
      variant={variant}
      size={size}
      onClick={() => dialog.current?.showModal()}
      aria-label={dropzone ? copy.choose : copy.open}
    >
      <Icon.upload size={16} />
      {dropzone ? copy.choose : copy.open}
    </Button>
  );

  return (
    <>
      {dropzone ? (
        <section
          aria-label={copy.open}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files[0];
            if (!file) return;
            setDropped(file);
            setRun((current) => current + 1);
            dialog.current?.showModal();
          }}
          className={`hatch flex flex-wrap items-center justify-between gap-4 rounded-dialog border border-dashed p-7 transition-colors ${
            dragging ? "border-accent bg-surface-2" : "border-border"
          }`}
        >
          <div className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 text-body">
              <Icon.upload size={22} />
            </span>
            <div className="flex flex-col gap-1">
              <span className="text-[15px]">{copy.drop}</span>
              <span className="text-[13px] text-muted">{copy.dropHint}</span>
            </div>
          </div>
          {trigger}
        </section>
      ) : (
        trigger
      )}

      <Modal
        ref={dialog}
        title={copy.title}
        onCloseAttempt={onCloseAttempt}
        onClose={() => {
          if (
            shouldBounceForcedClose({
              inFlight: ingestRequestPending(),
              imported: status.imported,
              atDone: status.atDone,
              closeConfirmed: closeConfirmed.current,
            })
          ) {
            dialog.current?.showModal();
            returnFocus(
              focusAfterBounce<Focusable>(
                confirmingClose,
                keepButton.current,
                returnTo.current,
              ),
            );
            return;
          }
          closeConfirmed.current = false;
          returnTo.current = null;
          setStatus(IDLE);
          setDropped(null);
          setConfirmingClose(false);
          setRun((current) => current + 1);
          void revalidator.revalidate();
        }}
      >
        <IngestStepper
          key={run}
          initialFile={dropped ?? undefined}
          onStatusChange={setStatus}
          onFinish={() => dialog.current?.close()}
        />

        {confirmingClose && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/40 p-4">
            <div
              role="alertdialog"
              aria-modal="true"
              aria-describedby={confirmId}
              className="flex w-full max-w-sm flex-col items-center gap-3 rounded-dialog border border-border-subtle bg-panel px-7 py-6 text-center"
            >
              <p id={confirmId} className="text-[15px]">
                {copy.closeConfirm.body(status.importedCount)}
              </p>
              <p className="text-[13px] text-muted">{copy.closeConfirm.hint}</p>
              <div className="mt-1 flex gap-2">
                <Button ref={keepButton} variant="primary" onClick={keep}>
                  {copy.closeConfirm.keep}
                </Button>
                <Button
                  onClick={() => {
                    closeConfirmed.current = true;
                    dialog.current?.close();
                  }}
                >
                  {copy.closeConfirm.close}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
