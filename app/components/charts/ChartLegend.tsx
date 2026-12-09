export interface LegendItem {
  label: string;
  mark: "line" | "dash" | "dot" | "ring" | "band" | "bar" | "tick" | "swatch";
  color?: string;
  hatched?: boolean;
}

export function ChartLegend({ items }: { items: readonly LegendItem[] }) {
  return (
    <ul className="flex flex-wrap gap-4 text-[12px] text-muted">
      {items.map((item) => {
        const color = item.color ?? "var(--color-dn-1)";
        return (
          <li key={item.label} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className={`${item.hatched ? "hatch " : ""}${
                item.mark === "swatch"
                  ? "size-3 rounded-[4px]"
                  : item.mark === "dot"
                    ? "size-2 rounded-full"
                    : item.mark === "ring"
                      ? "size-2 rounded-full border-[1.5px]"
                      : item.mark === "bar"
                        ? "h-2.5 w-3.5 rounded-full"
                        : item.mark === "tick"
                          ? "h-3 w-0"
                          : item.mark === "band"
                            ? "h-2.5 w-3.5 rounded-xs opacity-30"
                            : item.mark === "dash"
                              ? "w-3.5 border-t-2 border-dashed"
                              : "h-0.5 w-3.5"
              }`}
              style={
                item.mark === "dash" || item.mark === "ring"
                  ? { borderColor: color }
                  : item.mark === "tick"
                    ? { borderLeft: `1px dashed ${color}` }
                    : { backgroundColor: color }
              }
            />
            {item.label}
          </li>
        );
      })}
    </ul>
  );
}
