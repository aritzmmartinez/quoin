import { useSearchParams } from "react-router";

import {
  ALLOCATION_VIEWS,
  type AllocationView,
  useCopy,
  viewHref,
} from "~/lib";

import { SegmentedLinks } from "../ui/Segmented";

export function ViewTabs({ value }: { value: AllocationView }) {
  const t = useCopy();
  const [params] = useSearchParams();
  const copy = t.allocation.views;

  return (
    <SegmentedLinks
      label={copy.label}
      value={value}
      segments={ALLOCATION_VIEWS.map((view) => ({
        key: view,
        label: copy[view],
        href: viewHref(params, view),
      }))}
    />
  );
}
