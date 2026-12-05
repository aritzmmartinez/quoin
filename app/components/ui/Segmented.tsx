import { useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigation } from "react-router";

const RAIL =
  "relative inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-border-subtle bg-bg p-1";
const SEGMENT =
  "relative z-10 flex h-7.5 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-[13px] transition-colors duration-200";
const ACTIVE = "font-medium text-on-accent";
const IDLE = "text-muted hover:text-text";

interface Pill {
  left: number;
  width: number;
  animate: boolean;
}

function usePill<T extends HTMLElement>(value: string) {
  const rail = useRef<T>(null);
  const [pill, setPill] = useState<Pill | null>(null);
  useLayoutEffect(() => {
    const node = rail.current;
    if (!node) return;
    const measure = () => {
      const active = node.querySelector<HTMLElement>("[data-active]");
      setPill((previous) =>
        active
          ? {
              left: active.offsetLeft,
              width: active.offsetWidth,
              animate: previous !== null,
            }
          : null,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [value]);
  return { rail, pill };
}

function PillMark({ pill }: { pill: Pill | null }) {
  if (!pill) return null;
  return (
    <span
      aria-hidden
      className={`absolute inset-y-1 left-0 rounded-full bg-accent ${
        pill.animate
          ? "transition-[translate,width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
          : ""
      }`}
      style={{ translate: `${pill.left}px 0`, width: pill.width }}
    />
  );
}

function segmentClass(active: boolean, measured: boolean): string {
  if (!active) return `${SEGMENT} ${IDLE}`;
  return `${SEGMENT} ${ACTIVE} ${measured ? "" : "bg-accent"}`;
}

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
  const navigation = useNavigation();
  const [clicked, setClicked] = useState<K | null>(null);
  const shown =
    navigation.state !== "idle" && clicked !== null ? clicked : value;
  const { rail, pill } = usePill<HTMLElement>(shown);
  return (
    <nav ref={rail} aria-label={label} className={`${RAIL} ${className}`}>
      <PillMark pill={pill} />
      {segments.map((segment) => (
        <Link
          key={segment.key}
          to={segment.href}
          onClick={() => {
            setClicked(segment.key);
            segment.onClick?.();
          }}
          preventScrollReset={preventScrollReset}
          title={segment.hint}
          aria-current={segment.key === value ? "page" : undefined}
          data-active={segment.key === shown || undefined}
          className={segmentClass(segment.key === shown, pill !== null)}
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
  const { rail, pill } = usePill<HTMLDivElement>(value);
  return (
    <div
      ref={rail}
      role="group"
      aria-label={label}
      className={`${RAIL} ${className}`}
    >
      <PillMark pill={pill} />
      {segments.map((segment) => (
        <button
          key={segment.key}
          type="button"
          onClick={() => onSelect(segment.key)}
          title={segment.hint}
          aria-pressed={segment.key === value}
          data-active={segment.key === value || undefined}
          className={segmentClass(segment.key === value, pill !== null)}
        >
          {segment.label}
        </button>
      ))}
    </div>
  );
}
