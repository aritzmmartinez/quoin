import { type RateConflict, useCopy, useFormat } from "~/lib";

export function RateConflicts({
  conflicts,
  title,
  className = "mt-3 border-t border-border pt-3",
}: {
  conflicts: readonly RateConflict[];
  title?: (currencies: readonly string[]) => string;
  className?: string;
}) {
  const copy = useCopy().fx.rateConflict;
  const { formatCalendarDate, formatQuantity } = useFormat();
  if (conflicts.length === 0) return null;

  const currencies = [...new Set(conflicts.map((c) => c.currency))];
  return (
    <div className={`${className} text-[12px] text-negative`}>
      <p>{(title ?? copy.title)(currencies)}</p>
      <ul className="mt-2 font-mono">
        {conflicts.map((c) => (
          <li key={`${c.currency}-${c.day}`}>
            {copy.line(
              c.currency,
              formatCalendarDate(c.day),
              formatQuantity(c.stored),
              formatQuantity(c.incoming),
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
