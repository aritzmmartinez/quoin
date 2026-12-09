import { Link, useSearchParams } from "react-router";

import {
  BROKER_PARAM,
  BROKERS,
  INSTRUMENT_PARAM,
  MOVEMENT_TYPES,
  type MovementFilters,
  type MovementTypeFilter,
  PAGE_PARAM,
  TYPE_PARAM,
  useCopy,
  YEAR_PARAM,
} from "~/lib";

import { Icon } from "../ui/icons";
import { SegmentedLinks } from "../ui/Segmented";
import { Select } from "../ui/Select";

const ALL = "all";

export function MovementFiltersBar({
  filters,
  years,
  instrumentName,
}: {
  filters: MovementFilters;
  years: readonly number[];
  instrumentName: string | null;
}) {
  const t = useCopy();
  const copy = t.movements.filters;
  const [params, setParams] = useSearchParams();

  const hrefWith = (key: string, value: string | null): string => {
    const next = new URLSearchParams(params);
    next.delete(PAGE_PARAM);
    if (value === null) next.delete(key);
    else next.set(key, value);
    const query = next.toString();
    return query === "" ? "?" : `?${query}`;
  };
  const set = (key: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete(PAGE_PARAM);
        if (value === ALL) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { preventScrollReset: true },
    );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
      <SegmentedLinks<MovementTypeFilter>
        label={copy.type}
        value={filters.type}
        preventScrollReset
        segments={MOVEMENT_TYPES.map((key) => ({
          key,
          label: copy.types[key],
          href: hrefWith(TYPE_PARAM, key === ALL ? null : key),
        }))}
      />
      <div className="flex flex-wrap items-center gap-2">
        {instrumentName !== null && (
          <Link
            to={hrefWith(INSTRUMENT_PARAM, null)}
            preventScrollReset
            aria-label={copy.clearInstrument}
            title={copy.clearInstrument}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-border pl-4 pr-3 text-[13px] text-body transition-colors hover:border-muted"
          >
            {copy.instrument(instrumentName)}
            <Icon.close size={14} />
          </Link>
        )}
        <Select
          label={copy.broker}
          value={filters.broker ?? ALL}
          onChange={(value) => set(BROKER_PARAM, value)}
          options={[
            { value: ALL, label: copy.allBrokers },
            ...BROKERS.map((broker) => ({
              value: broker,
              label: t.movements.brokers[broker],
            })),
          ]}
        />
        <Select
          label={copy.year}
          value={filters.year === null ? ALL : String(filters.year)}
          onChange={(value) => set(YEAR_PARAM, value)}
          options={[
            { value: ALL, label: copy.allYears },
            ...years.map((year) => ({
              value: String(year),
              label: String(year),
            })),
          ]}
        />
      </div>
    </div>
  );
}
