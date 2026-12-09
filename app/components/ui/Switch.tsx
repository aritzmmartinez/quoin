import type { ReactNode } from "react";

export function Switch({
  name,
  value = "1",
  defaultChecked,
  checked,
  onChange,
  children,
}: {
  name?: string;
  value?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="group inline-flex cursor-pointer select-none items-center gap-3 text-[13px] text-body hover:text-text">
      <input
        type="checkbox"
        role="switch"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        checked={checked}
        onChange={onChange && ((event) => onChange(event.target.checked))}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative h-5 w-9 shrink-0 rounded-full border border-border bg-surface-2 transition-colors group-has-checked:border-accent group-has-checked:bg-accent group-has-focus-visible:outline group-has-focus-visible:outline-2 group-has-focus-visible:outline-offset-2 group-has-focus-visible:outline-text"
      >
        <span className="absolute left-0.5 top-1/2 size-3.5 -translate-y-1/2 rounded-full bg-muted transition-transform group-has-checked:translate-x-4 group-has-checked:bg-on-accent" />
      </span>
      {children}
    </label>
  );
}
