import { Icon } from "./icons";

const SIZE = {
  md: {
    step: "size-9",
    glyph: 14,
    output: "min-w-16 text-[14px]",
  },
  lg: {
    step: "size-12",
    glyph: 18,
    output: "min-w-28 text-[44px] font-extralight",
  },
} as const;

export function Stepper({
  value,
  min,
  max,
  onChange,
  format,
  label,
  decreaseLabel,
  increaseLabel,
  size = "md",
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  format: (value: number) => string;
  label: string;
  decreaseLabel: string;
  increaseLabel: string;
  size?: keyof typeof SIZE;
}) {
  const { step, glyph, output } = SIZE[size];
  const button = `flex ${step} shrink-0 items-center justify-center rounded-full border border-border text-body transition-colors enabled:hover:bg-surface-2 enabled:hover:text-text disabled:opacity-30`;

  return (
    <div role="group" aria-label={label} className="flex items-center gap-3">
      <button
        type="button"
        aria-label={decreaseLabel}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={button}
      >
        <Icon.remove size={glyph} />
      </button>
      <output
        aria-live="polite"
        className={`text-center font-mono tabular-nums ${output}`}
      >
        {format(value)}
      </output>
      <button
        type="button"
        aria-label={increaseLabel}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className={button}
      >
        <Icon.add size={glyph} />
      </button>
    </div>
  );
}
