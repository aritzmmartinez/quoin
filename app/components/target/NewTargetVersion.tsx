import { useCallback, useRef } from "react";

import { useCopy } from "~/lib";
import { Button } from "../ui/Button";
import { Icon } from "../ui/icons";
import { Modal, ModalActions } from "../ui/Modal";
import { TargetForm, TargetSubmit } from "./TargetForm";

export function NewTargetVersion({
  defaultLines,
  today,
}: {
  defaultLines: string;
  today: string;
}) {
  const t = useCopy();
  const copy = t.target.form;
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useCallback(() => dialog.current?.close(), []);

  return (
    <>
      <Button variant="primary" onClick={() => dialog.current?.showModal()}>
        <Icon.add size={16} />
        {copy.title}
      </Button>
      <Modal
        ref={dialog}
        variant="side"
        title={copy.title}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              {t.common.cancel}
            </Button>
            <ModalActions>
              <TargetSubmit />
            </ModalActions>
          </>
        }
      >
        <TargetForm defaultLines={defaultLines} today={today} onSaved={close} />
      </Modal>
    </>
  );
}
