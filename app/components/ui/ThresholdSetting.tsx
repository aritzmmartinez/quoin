import Decimal from "decimal.js";
import { useRef, useState } from "react";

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
import { Modal, ModalActions } from "./Modal";
import { Stepper } from "./Stepper";

/**
 * Written from the client with no revalidation, like the theme: nothing on
 * `/settings` is computed from it, and `/allocation` reads the cookie in its
 * own loader on the next visit. The dialog edits a draft; only Save writes.
 */
export function ThresholdSetting({ threshold }: { threshold: string }) {
  const t = useCopy();
  const copy = t.settings.portfolio.threshold;
  const { formatPercent } = useFormat();
  const [percent, setPercent] = useState(() => thresholdPercent(threshold));
  const [draft, setDraft] = useState(percent);
  const dialog = useRef<HTMLDialogElement>(null);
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
      </Modal>
    </>
  );
}
