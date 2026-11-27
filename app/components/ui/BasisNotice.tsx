import { useCopy, useFormat } from "~/lib";

import { basisNotice, type BasisNoticeProps } from "./basis-notice";
import { IpcSyncButton } from "./IpcSyncButton";

export type { BasisNoticeProps };

export function BasisNotice(props: BasisNoticeProps) {
  const t = useCopy();
  const { formatPeriod } = useFormat();
  const body = basisNotice(t, formatPeriod, props);
  if (body === null) return null;

  return (
    <div className="flex max-w-[70ch] items-start justify-between gap-3 rounded-[18px] bg-surface-2 px-4 py-3">
      <p className="text-[13px] leading-relaxed text-body">{body}</p>
      <IpcSyncButton />
    </div>
  );
}
