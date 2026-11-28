export interface MeterSegment {
  width: number;
  color: string;
  opacity?: number;
  hatched?: boolean;
}

export function MeterBar({
  segments,
  marker = null,
  className = "h-2",
  label,
}: {
  segments: readonly MeterSegment[];
  marker?: number | null;
  className?: string;
  label?: string;
}) {
  let offset = 0;

  return (
    <div
      className={`relative overflow-hidden rounded-full bg-border-subtle ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      {segments.map((segment, index) => {
        const left = offset;
        offset += segment.width;
        return (
          <span
            key={index}
            className={`absolute inset-y-0 ${segment.hatched ? "hatch" : ""}`}
            style={{
              left: `${left}%`,
              width: `${segment.width}%`,
              backgroundColor: segment.color,
              opacity: segment.opacity,
            }}
          />
        );
      })}

      {marker !== null && (
        <span
          aria-hidden
          className="absolute inset-y-0 w-0 border-l border-dashed border-muted"
          style={{ left: `${marker}%`, opacity: 0.6 }}
        />
      )}
    </div>
  );
}
