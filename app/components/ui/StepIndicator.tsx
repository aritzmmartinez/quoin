import { useCopy } from "~/lib";

import { Icon } from "./icons";

export interface Step<K extends string> {
  key: K;
  label: string;
}

export function StepIndicator<K extends string>({
  steps,
  current,
  reached = current,
  onGo,
  disabled = false,
}: {
  steps: readonly Step<K>[];
  current: K;
  reached?: K;
  onGo?: (key: K) => void;
  disabled?: boolean;
}) {
  const t = useCopy();
  const at = steps.findIndex((step) => step.key === current);
  const furthest = steps.findIndex((step) => step.key === reached);

  return (
    <ol aria-label={t.steps.label} className="flex items-center gap-3">
      {steps.map((step, index) => {
        const done = index < at;
        const isCurrent = index === at;
        const canGo = onGo !== undefined && index <= furthest && !isCurrent;
        const marker = `flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-[13px] transition-colors ${
          done
            ? "bg-accent text-on-accent"
            : isCurrent
              ? "text-text ring-[1.5px] ring-inset ring-accent"
              : "text-muted ring-1 ring-inset ring-border"
        }`;
        const inner = done ? (
          <Icon.check size={15} strokeWidth={2} />
        ) : (
          index + 1
        );
        const suffix = done ? t.steps.done : isCurrent ? t.steps.current : "";

        return (
          <li key={step.key} className="contents">
            {index > 0 && (
              <span
                aria-hidden
                className={`h-px min-w-4 flex-1 ${done || isCurrent ? "bg-accent" : "bg-border"}`}
              />
            )}
            <span
              aria-current={isCurrent ? "step" : undefined}
              className="flex items-center gap-3"
            >
              {canGo ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onGo(step.key)}
                  aria-label={t.steps.goTo(step.label)}
                  className={`${marker} hover:ring-accent disabled:pointer-events-none disabled:opacity-30`}
                >
                  {inner}
                </button>
              ) : (
                <span aria-hidden className={marker}>
                  {inner}
                </span>
              )}
              <span
                className={`hidden whitespace-nowrap text-[14px] sm:inline ${
                  isCurrent
                    ? "font-medium text-text"
                    : done
                      ? "text-body"
                      : "text-muted"
                }`}
              >
                {step.label}
                <span className="sr-only">{suffix}</span>
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
