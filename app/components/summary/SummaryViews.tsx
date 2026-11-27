import type { ReactNode } from "react";
import { Link } from "react-router";

import { useCopy, useFormat } from "~/lib";

import { signClass } from "../ui/signed";

const PILL =
  "flex h-9 items-center gap-2 whitespace-nowrap rounded-full border border-border px-4 text-[13px] text-body transition-colors hover:bg-surface-2 hover:text-text";

function Pill({
  to,
  label,
  figure,
}: {
  to: string;
  label: string;
  figure?: ReactNode;
}) {
  return (
    <Link to={to} className={PILL}>
      {label}
      {figure}
    </Link>
  );
}

export function SummaryViews({
  opportunity,
  ter,
}: {
  opportunity: { difference: string } | null;
  ter: { weightedTer: string } | null;
}) {
  const t = useCopy();
  const { formatSignedMoney, formatPercent } = useFormat();

  return (
    <nav aria-label={t.summary.moreViews} className="flex flex-wrap gap-2">
      <Pill to="/realized" label={t.realized.title} />
      <Pill
        to="/opportunity-cost"
        label={t.opportunity.title}
        figure={
          opportunity && (
            <span className={`font-mono ${signClass(opportunity.difference)}`}>
              {formatSignedMoney(opportunity.difference, 0).text}
            </span>
          )
        }
      />
      <Pill
        to="/ter-cost"
        label={t.ter.title}
        figure={
          ter && (
            <span className="font-mono text-muted">
              {formatPercent(ter.weightedTer, 2)}
            </span>
          )
        }
      />
    </nav>
  );
}
