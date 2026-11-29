import { useId, useRef, type ReactNode, type Ref } from "react";

import { useCopy } from "~/lib";
import { Button } from "./Button";
import { Icon } from "./icons";
import {
  NO_PRESS,
  attemptClose,
  handleBackdropClick,
  handleDialogCancel,
  pressEnded,
  pressStarted,
} from "./modal-close";

const VARIANT = {
  dialog: "m-auto max-h-[min(820px,calc(100dvh-2rem))]",
  side: "my-4 ml-auto mr-4 h-[calc(100dvh-2rem)] max-h-none",
} as const;

const WIDTH = {
  sm: "w-[min(29rem,calc(100vw-2rem))]",
  md: "w-[min(39rem,calc(100vw-2rem))]",
  lg: "w-[min(48rem,calc(100vw-2rem))]",
} as const;

export function Modal({
  ref,
  title,
  description,
  icon,
  children,
  footer,
  variant = "dialog",
  width = "md",
  onClose,
  onCloseAttempt,
}: {
  ref: Ref<HTMLDialogElement>;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  variant?: keyof typeof VARIANT;
  width?: keyof typeof WIDTH;
  onClose?: () => void;
  onCloseAttempt?: () => boolean;
}) {
  const t = useCopy();
  const id = `modal-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const press = useRef(NO_PRESS);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(event) =>
        handleDialogCancel(event, onCloseAttempt, () =>
          event.currentTarget.close(),
        )
      }
      onPointerDown={(event) => {
        press.current = pressStarted(event);
      }}
      onPointerUp={(event) => {
        press.current = pressEnded(press.current, event);
      }}
      onClick={(event) => {
        const ended = press.current;
        press.current = NO_PRESS;
        handleBackdropClick(event, ended, onCloseAttempt, () =>
          event.currentTarget.close(),
        );
      }}
      aria-labelledby={id}
      className={`${VARIANT[variant]} ${WIDTH[width]} flex-col overflow-hidden rounded-dialog border border-border-subtle bg-panel p-0 text-text shadow-panel open:flex backdrop:bg-black/60`}
    >
      <div className="flex shrink-0 items-start justify-between gap-4 px-7 pt-6">
        <div className="flex min-w-0 flex-col gap-2">
          {icon}
          <h2 id={id} className="text-[20px] font-normal tracking-tight">
            {title}
          </h2>
          {description && (
            <p className="text-[14px] leading-relaxed text-muted">
              {description}
            </p>
          )}
        </div>
        <Button
          variant="default"
          size="icon"
          aria-label={t.common.close}
          className="shrink-0"
          onClick={(event) => {
            const dialog = event.currentTarget.closest("dialog");
            if (dialog) attemptClose(onCloseAttempt, () => dialog.close());
          }}
        >
          <Icon.close size={18} />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">{children}</div>

      {footer && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-7 py-4">
          {footer}
        </div>
      )}
    </dialog>
  );
}

export function ModalActions({ children }: { children: ReactNode }) {
  return (
    <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>
  );
}
