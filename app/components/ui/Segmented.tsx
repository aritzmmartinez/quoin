import { Link } from "react-router";

const RAIL =
  "inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-border-subtle bg-bg p-1";
const SEGMENT =
  "flex h-7.5 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-[13px] transition-colors";
const ACTIVE = "bg-accent font-medium text-on-accent";
const IDLE = "text-muted hover:text-text";

const PILLS = "flex flex-wrap gap-2";
const PILL =
  "flex h-9 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[13px] transition-colors";
const PILL_ACTIVE = "border-accent bg-accent font-medium text-on-accent";
const PILL_IDLE = "border-border text-body hover:bg-surface-2 hover:text-text";

export interface Segment<K extends string> {
  key: K;
  label: string;
  hint?: string;
}

export interface LinkSegment<K extends string> extends Segment<K> {
  href: string;
  onClick?: () => void;
}

export function SegmentedLinks<K extends string>({
  label,
  segments,
  value,
  preventScrollReset,
  className = "",
}: {
  label: string;
  segments: readonly LinkSegment<K>[];
  value: K;
  preventScrollReset?: boolean;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={`${RAIL} ${className}`}>
      {segments.map((segment) => (
        <Link
          key={segment.key}
          to={segment.href}
          onClick={segment.onClick}
          preventScrollReset={preventScrollReset}
          title={segment.hint}
          aria-current={segment.key === value ? "page" : undefined}
          className={`${SEGMENT} ${segment.key === value ? ACTIVE : IDLE}`}
        >
          {segment.label}
        </Link>
      ))}
    </nav>
  );
}

export function PillLinks<K extends string>({
  label,
  segments,
  value,
  className = "",
}: {
  label: string;
  segments: readonly LinkSegment<K>[];
  value: K;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={`${PILLS} ${className}`}>
      {segments.map((segment) => (
        <Link
          key={segment.key}
          to={segment.href}
          title={segment.hint}
          aria-current={segment.key === value ? "page" : undefined}
          className={`${PILL} ${segment.key === value ? PILL_ACTIVE : PILL_IDLE}`}
        >
          {segment.label}
        </Link>
      ))}
    </nav>
  );
}

export function SegmentedButtons<K extends string>({
  label,
  segments,
  value,
  onSelect,
  className = "",
}: {
  label: string;
  segments: readonly Segment<K>[];
  value: K;
  onSelect: (key: K) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`${RAIL} ${className}`}>
      {segments.map((segment) => (
        <button
          key={segment.key}
          type="button"
          onClick={() => onSelect(segment.key)}
          title={segment.hint}
          aria-pressed={segment.key === value}
          className={`${SEGMENT} ${segment.key === value ? ACTIVE : IDLE}`}
        >
          {segment.label}
        </button>
      ))}
    </div>
  );
}
