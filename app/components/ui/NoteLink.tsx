import { useRef, type ReactNode } from "react";

import { useCopy } from "~/lib";

import { Button } from "./Button";
import { Modal, ModalActions } from "./Modal";

export function NoteLink({
  title,
  className = "",
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  const t = useCopy();
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className={`underline decoration-dotted underline-offset-4 transition-colors hover:text-text ${className}`}
      >
        {title}
      </button>

      <Modal
        ref={dialog}
        title={title}
        width="sm"
        footer={
          <ModalActions>
            <Button variant="primary" onClick={() => dialog.current?.close()}>
              {t.common.close}
            </Button>
          </ModalActions>
        }
      >
        {children}
      </Modal>
    </>
  );
}
