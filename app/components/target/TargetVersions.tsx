import { useFetcher } from "react-router";

import { type TargetVersionRow, useCopy, useFormat } from "~/lib";
import { Button } from "../ui/Button";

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

  return (
    <li className="flex items-center gap-3 border-t border-border-subtle py-4 first:border-t-0 first:pt-0">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[14px] text-text">{version.name}</span>
        <span className="text-[12px] text-muted">
          {formatCalendarDate(version.activeFrom)} ·{" "}
          {copy.summary(version.lineCount, formatMoney(version.monthlyTotal))}
        </span>
        {version.note && (
          <span className="text-[12px] text-muted">{version.note}</span>
        )}
      </div>

      {version.isActive && (
        <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-[12px] font-medium text-on-accent">
          {copy.active}
        </span>
      )}
      <fetcher.Form method="post">
        <input type="hidden" name="intent" value="delete" />
        <input type="hidden" name="id" value={version.id} />
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? copy.deleting : copy.delete}
        </Button>
      </fetcher.Form>
    </li>
  );
}
