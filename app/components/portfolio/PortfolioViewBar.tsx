import { useSearchParams } from "react-router";

import {
  ASSET_GROUPS,
  type AssetGroup,
  CATEGORY_PARAM,
  GROUP_PARAM,
  type PortfolioGrouping,
  type PortfolioRow,
  type PortfolioView,
  PORTFOLIO_QUERY_PARAM,
  useCopy,
} from "~/lib";

import { Icon } from "../ui/icons";
import { SegmentedLinks } from "../ui/Segmented";

const ALL = "all";

export function PortfolioViewBar({
  rows,
  view,
}: {
  rows: readonly PortfolioRow[];
  view: PortfolioView;
}) {
  const t = useCopy();
  const copy = t.portfolio.view;
  const [params, setParams] = useSearchParams();
  const present = ASSET_GROUPS.filter((group) =>
    rows.some((row) => row.group === group),
  );

  const hrefWith = (key: string, value: string | null): string => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(key);
    else next.set(key, value);
    const query = next.toString();
    return query === "" ? "?" : `?${query}`;
  };
  const setQuery = (value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === "") next.delete(PORTFOLIO_QUERY_PARAM);
        else next.set(PORTFOLIO_QUERY_PARAM, value);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
      <div className="flex flex-wrap items-center gap-3">
        {present.length > 1 && (
          <SegmentedLinks<AssetGroup | typeof ALL>
            label={copy.category}
            value={view.category ?? ALL}
            preventScrollReset
            segments={[
              {
                key: ALL,
                label: copy.allCategories,
                href: hrefWith(CATEGORY_PARAM, null),
              },
              ...present.map((group) => ({
                key: group,
                label: t.portfolio.groups[group],
                href: hrefWith(CATEGORY_PARAM, group),
              })),
            ]}
          />
        )}
        <SegmentedLinks<PortfolioGrouping>
          label={copy.grouping}
          value={view.grouping}
          preventScrollReset
          segments={[
            {
              key: "category",
              label: copy.byCategory,
              href: hrefWith(GROUP_PARAM, null),
            },
            {
              key: "none",
              label: copy.ungrouped,
              href: hrefWith(GROUP_PARAM, "none"),
            },
          ]}
        />
      </div>
      <label className="flex h-9 items-center gap-2 rounded-full border border-border px-3.5 text-muted focus-within:border-muted">
        <Icon.search size={16} className="shrink-0" />
        <span className="sr-only">{copy.search}</span>
        <input
          type="search"
          value={view.query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={copy.search}
          className="w-44 min-w-0 bg-transparent text-[13px] text-text outline-none"
        />
      </label>
    </div>
  );
}
