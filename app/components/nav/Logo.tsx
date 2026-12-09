export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="9" className="fill-accent" />
      <rect
        x="9.25"
        y="9.25"
        width="13.5"
        height="13.5"
        rx="3.5"
        fill="none"
        strokeWidth="2.5"
        className="stroke-on-accent"
      />
      <rect x="18" y="18" width="10" height="10" className="fill-accent" />
    </svg>
  );
}
