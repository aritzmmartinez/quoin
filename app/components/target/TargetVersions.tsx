import { useState } from "react";
import { useFetcher } from "react-router";

import { type TargetVersionRow, useCopy, useFormat } from "~/lib";
import { Button } from "../ui/Button";
import { ClampedNote } from "../ui/ClampedNote";
import { Icon } from "../ui/icons";

export function TargetVersions({ versions }: { versions: TargetVersionRow[] }) {
  const t = useCopy();
  const copy = t.target.history;

  if (versions.length === 0) {
    return <p className="py-6 text-[13px] text-muted">{copy.empty}</p>;
  }

  return (
    <ul>
      {versions.map((version) => (
        <VersionRow key={version.id} version={version} />
      ))}
    </ul>
  );
}

function VersionRow({ version }: { version: TargetVersionRow }) {
  const { formatMoney, formatCalendarDate } = useFormat();
  const t = useCopy();
  const copy = t.target.history;
  const fetcher = useFetcher();
  const busy = fetcher.state !== "idle";
  const [open, setOpen] = useState(false);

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
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="delete" />
            <input type="hidden" name="id" value={version.id} />
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? copy.deleting : copy.delete}
            </Button>
          </fetcher.Form>
        </div>
      )}
    </li>
  );
}
