import { useCopy, useFormat } from "~/lib";
import type { SourceStatus } from "~/lib/external-data";

import { Button } from "../ui/Button";
import { Icon } from "../ui/icons";
import { SettingRow } from "./SettingRow";

export function ExternalDataSource({
  label,
  hint,
  status,
  idle,
  refresh,
  busy,
}: {
  label: string;
  hint: string;
  status: SourceStatus;
  idle?: string;
  refresh: () => void;
  busy: boolean;
}) {
  const t = useCopy();
  const { formatCalendarDate, formatPeriod, formatRelativeTime } = useFormat();
  const copy = t.settings.externalData;

  const until = status.until;
  const date =
    until === null
      ? null
      : until.kind === "period"
        ? formatPeriod(until.value)
        : formatCalendarDate(until.value);

  return (
    <SettingRow
      label={label}
      hint={hint}
      detail={
        <span className="flex flex-col gap-0.5 text-[12px] text-muted">
          {status.idle ? (
            <span>{idle}</span>
          ) : (
            <>
              <span>
                {status.lastChecked
                  ? copy.lastChecked(formatRelativeTime(status.lastChecked))
                  : copy.neverChecked}
              </span>
              <span>
                {date === null
                  ? copy.noData
                  : until?.name
                    ? copy.dataUntilFor(date, until.name)
                    : copy.dataUntil(date)}
              </span>
            </>
          )}
        </span>
      }
    >
      <Button onClick={refresh} disabled={busy}>
        <Icon.sync size={16} className={busy ? "animate-spin" : undefined} />
        {busy ? copy.refreshing : copy.refresh}
      </Button>
    </SettingRow>
  );
}
