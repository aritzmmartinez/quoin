import {
  useState,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

export function CollapsedTip({
  label,
  enabled,
  children,
}: {
  label: string;
  enabled: boolean;
  children: ReactNode;
}) {
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);

  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (wasEnabled !== enabled) {
    setWasEnabled(enabled);
    setAt(null);
  }

  function show(
    event: MouseEvent<HTMLSpanElement> | FocusEvent<HTMLSpanElement>,
  ) {
    if (!enabled) return;
    const box = event.currentTarget.firstElementChild?.getBoundingClientRect();
    if (box) setAt({ left: box.right + 16, top: box.top + box.height / 2 });
  }

  return (
    <span
      className="contents"
      onMouseEnter={show}
      onMouseLeave={() => setAt(null)}
      onFocus={show}
      onBlur={() => setAt(null)}
    >
      {children}
      {enabled &&
        at &&
        createPortal(
          <span
            aria-hidden
            className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-full bg-accent px-3 py-2 text-[13px] font-medium leading-none text-on-accent shadow-panel"
            style={{ left: at.left, top: at.top }}
          >
            {label}
          </span>,
          document.body,
        )}
    </span>
  );
}
