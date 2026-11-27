import { useNavigate, useSearchParams } from "react-router";

import type { FundOverlapPair } from "~/core/projections";
import {
  includeSoldHref,
  modeHref,
  OVERLAP_MODES,
  type OverlapMode,
  useCopy,
} from "~/lib";

import { Checkbox } from "../ui/Checkbox";
import { Explainer } from "../ui/Explainer";
import { Hint } from "../ui/Hint";
import { Icon } from "../ui/icons";
import { SegmentedLinks } from "../ui/Segmented";
import { OverlapList } from "./OverlapList";
import { OverlapMatrix } from "./OverlapMatrix";

export interface OverlapFund {
  id: string;
  name: string;
}

export function OverlapPanel({
  funds,
  pairs,
  mode,
  includeSold,
}: {
  funds: readonly OverlapFund[];
  pairs: readonly FundOverlapPair[];
  mode: OverlapMode;
  includeSold: boolean;
}) {
  const t = useCopy();
  const copy = t.overlap;

  if (funds.length < 2) {
    return (
      <section className="flex flex-col gap-4 border-t border-border-subtle pt-6">
        <h2 className="text-[18px] font-medium tracking-tight">{copy.title}</h2>
        <p className="max-w-[70ch] text-[14px] leading-relaxed text-muted">
          {copy.empty}
        </p>
        <IncludeSoldToggle value={includeSold} />
      </section>
    );
  }

  return (
    <>
      <section className="flex flex-wrap items-end justify-between gap-6 border-t border-border-subtle pt-6">
        <div className="flex max-w-[60ch] flex-col gap-2">
          <h2 className="text-[18px] font-medium tracking-tight">
            {copy.title}
          </h2>
          <p className="text-[13px] leading-relaxed text-muted">{copy.intro}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <IncludeSoldToggle value={includeSold} />
          <ModeTabs value={mode} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <span className="text-[12px] text-muted">
          {copy.header(funds.length, pairs.length)}
        </span>
        {mode === "matrix" ? (
          <OverlapMatrix funds={funds} pairs={pairs} />
        ) : (
          <OverlapList funds={funds} pairs={pairs} />
        )}
        <Explainer tone="footnote">{copy.note}</Explainer>
      </section>
    </>
  );
}

function IncludeSoldToggle({ value }: { value: boolean }) {
  const t = useCopy();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const copy = t.overlap;

  return (
    <div className="flex items-center gap-1.5">
      <Checkbox
        name="includeSold"
        checked={value}
        onChange={(checked) =>
          void navigate(includeSoldHref(params, checked), {
            preventScrollReset: true,
          })
        }
      >
        {copy.includeSold}
      </Checkbox>
      <Hint
        label={copy.includeSoldHint}
        name={copy.includeSold}
        className="shrink-0 text-muted"
      >
        <Icon.info size={16} />
      </Hint>
    </div>
  );
}

function ModeTabs({ value }: { value: OverlapMode }) {
  const t = useCopy();
  const [params] = useSearchParams();
  const copy = t.overlap.modes;

  return (
    <SegmentedLinks
      label={copy.label}
      value={value}
      segments={OVERLAP_MODES.map((mode) => ({
        key: mode,
        label: copy[mode],
        href: modeHref(params, mode),
      }))}
    />
  );
}
