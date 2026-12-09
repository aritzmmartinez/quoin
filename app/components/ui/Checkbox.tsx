import type { ReactNode } from "react";

import { Icon } from "./icons";

export function Checkbox({
  name,
  value = "1",
  defaultChecked = false,
  checked,
  onChange,
  children,
  className = "",
}: {
  name: string;
  value?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label
      className={`group inline-flex h-9 cursor-pointer select-none items-center gap-2 rounded-full border border-border px-4 text-[13px] text-body transition-colors hover:text-text has-checked:bg-surface-2 has-checked:text-text has-focus-visible:border-text ${className}`}
    >
      <input
        type="checkbox"
        name={name}
        value={value}
        {...(checked === undefined
          ? { defaultChecked }
          : {
              checked,
              onChange: (event) => onChange?.(event.target.checked),
            })}
        className="sr-only"
      />
      <span
        aria-hidden
        className="grid size-4 shrink-0 place-items-center rounded-full border border-muted transition-colors group-has-checked:border-text group-has-checked:bg-text"
      >
        <span className="text-bg opacity-0 transition-opacity group-has-checked:opacity-100">
          <Icon.check size={11} strokeWidth={2.5} />
        </span>
      </span>
      {children}
    </label>
  );
}
