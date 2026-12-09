import Decimal from "decimal.js";
import { useRef, useState } from "react";
import { useFetcher } from "react-router";

import {
  THRESHOLD_COOKIE,
  THRESHOLD_MAX_PERCENT,
  THRESHOLD_MIN_PERCENT,
  thresholdPercent,
  useCopy,
  useFormat,
  writePreferenceCookie,
} from "~/lib";

import { Button } from "./Button";
import { Icon } from "./icons";
import { Modal, ModalActions } from "./Modal";
import { Stepper } from "./Stepper";

/**
 * Written from the client with no revalidation, like the theme: nothing on
 * `/settings` is computed from it, and `/allocation` reads the cookie in its
 * own loader on the next visit. The dialog edits a draft; only Save writes.
 */
interface Leaf {
  key: string;
  name: string;
  weight: string;
}

export function ThresholdSetting({ threshold }: { threshold: string }) {
  const t = useCopy();
  const copy = t.settings.portfolio.threshold;
  const { formatPercent } = useFormat();
  const [percent, setPercent] = useState(() => thresholdPercent(threshold));
  const [draft, setDraft] = useState(percent);
  const dialog = useRef<HTMLDialogElement>(null);
  const leaves = useFetcher<{ leaves: Leaf[] }>();
  const format = (value: number) =>
    formatPercent(new Decimal(value).div(100).toString(), 0);

  function save() {
    writePreferenceCookie(THRESHOLD_COOKIE, String(draft));
    setPercent(draft);
    dialog.current?.close();
  }

  return (
    <>
      <Button
        onClick={() => {
          setDraft(percent);
          void leaves.load("/api/concentration");
          dialog.current?.showModal();
        }}
        aria-haspopup="dialog"
        className="font-mono"
      >
        {format(percent)}
      </Button>
      <Modal
        ref={dialog}
        title={copy.label}
        description={copy.hint}
        width="sm"
        footer={
          <ModalActions>
            <Button variant="ghost" onClick={() => dialog.current?.close()}>
              {t.common.cancel}
            </Button>
            <Button variant="primary" onClick={save}>
              {t.common.save}
            </Button>
          </ModalActions>
        }
      >
        <div className="flex justify-center py-4">
          <Stepper
            size="lg"
            value={draft}
            min={THRESHOLD_MIN_PERCENT}
            max={THRESHOLD_MAX_PERCENT}
            onChange={setDraft}
            format={format}
            label={copy.label}
            decreaseLabel={copy.decrease}
            increaseLabel={copy.increase}
          />
        </div>
        <ThresholdLeaves
          leaves={
            leaves.state === "idle" ? (leaves.data?.leaves ?? null) : null
          }
          percent={draft}
          format={format}
        />
      </Modal>
    </>
  );
}

function ThresholdLeaves({
  leaves,
  percent,
  format,
}: {
  leaves: readonly Leaf[] | null;
  percent: number;
  format: (value: number) => string;
}) {
  const t = useCopy();
  const copy = t.settings.portfolio.threshold;
  const { formatPercent } = useFormat();
  if (leaves === null) {
    return (
      <div className="flex items-center gap-2 border-t border-border-subtle pt-4 text-[13px] text-muted">
        <Icon.loading size={16} className="animate-spin" />
        {copy.loading}
      </div>
    );
  }
  const above = leaves.filter((leaf) =>
    new Decimal(leaf.weight).gte(new Decimal(percent).div(100)),
  );
  return (
    <div className="flex flex-col gap-2 border-t border-border-subtle pt-4">
      <span className="text-[13px] text-muted">
        {above.length === 0
          ? copy.noneAbove(format(percent))
          : copy.above(format(percent))}
      </span>
      {above.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {above.map((leaf) => (
            <li
              key={leaf.key}
              className="flex items-baseline justify-between gap-4 text-[14px]"
            >
              <span className="truncate">{leaf.name}</span>
              <span className="shrink-0 font-mono text-body">
                {formatPercent(leaf.weight, 1)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
