import { useRef, useState } from "react";
import { useFetcher } from "react-router";

import { type TargetVersionRow, useCopy, useFormat } from "~/lib";
import { Button } from "../ui/Button";
import { ClampedNote } from "../ui/ClampedNote";
import { Icon } from "../ui/icons";
import { Modal, ModalActions } from "../ui/Modal";
import { NewTargetVersion } from "./NewTargetVersion";

export function TargetVersions({
  versions,
  today,
}: {
  versions: TargetVersionRow[];
  today: string;
}) {
  const t = useCopy();
  const copy = t.target.history;

  if (versions.length === 0) {
    return <p className="py-6 text-[13px] text-muted">{copy.empty}</p>;
  }

  return (
    <ul>
      {versions.map((version) => (
        <VersionRow key={version.id} version={version} today={today} />
      ))}
    </ul>
  );
}

function VersionRow({
  version,
  today,
}: {
  version: TargetVersionRow;
  today: string;
}) {
  const { formatMoney, formatCalendarDate } = useFormat();
  const t = useCopy();
  const copy = t.target.history;
  const fetcher = useFetcher();
  const busy = fetcher.state !== "idle";
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <li className="border-t border-border-subtle first:border-t-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 py-3.5 text-left"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[14px] text-text">{version.name}</span>
          <span className="font-mono text-[12px] text-muted">
            {formatCalendarDate(version.activeFrom)} ·{" "}
            {copy.summary(version.lineCount, formatMoney(version.monthlyTotal))}
          </span>
        </span>
        {version.isActive && (
          <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-[11px] text-body">
            {copy.active}
          </span>
        )}
        <Icon.chevronDown
          size={16}
          className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="flex flex-col items-start gap-3 pb-4">
          {version.note && (
            <ClampedNote
              note={version.note}
              lines={3}
              title={t.target.noteTitle(version.name)}
              className="text-[13px] leading-relaxed text-body"
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <NewTargetVersion
              defaultLines={version.lines}
              today={today}
              label={copy.startFrom}
              variant="default"
              size="sm"
            />
            <Button
              variant="dangerOutline"
              size="sm"
              disabled={busy}
              onClick={() => dialog.current?.showModal()}
            >
              {busy ? copy.deleting : copy.delete}
            </Button>
          </div>
        </div>
      )}
      <Modal
        ref={dialog}
        title={copy.deleteTitle}
        width="sm"
        icon={
          <span className="flex size-13 items-center justify-center rounded-full bg-negative/12 text-negative">
            <Icon.delete size={24} />
          </span>
        }
        footer={
          <ModalActions>
            <Button variant="ghost" onClick={() => dialog.current?.close()}>
              {copy.cancel}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                void fetcher.submit(
                  { intent: "delete", id: version.id },
                  { method: "post" },
                );
                dialog.current?.close();
              }}
            >
              {copy.delete}
            </Button>
          </ModalActions>
        }
      >
        <p className="text-[14px] leading-relaxed text-body">
          {copy.confirmDelete(
            version.name,
            formatCalendarDate(version.activeFrom),
            version.isActive,
          )}
        </p>
      </Modal>
    </li>
  );
}
