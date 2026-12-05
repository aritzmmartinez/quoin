import { useCopy, useFormat } from "~/lib";

export function PricesPill({ day, today }: { day: string; today: string }) {
  const t = useCopy();
  const { formatCalendarDate } = useFormat();
  const current = day >= today;
  return (
    <span className="inline-flex h-9 items-center gap-2 rounded-full border border-border px-4 text-[13px] text-body">
      <span
        aria-hidden
        className={`size-[7px] rounded-full ${current ? "bg-positive" : "bg-muted"}`}
      />
      {current
        ? t.summary.status.pricesCurrent
        : t.summary.status.pricesOf(formatCalendarDate(day))}
    </span>
  );
}
