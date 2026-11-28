import type { ReactNode } from "react";
import { Link } from "react-router";

import { InfoHint } from "./Hint";
import { Icon } from "./icons";

const TONE = {
  raised: "border-t border-border-subtle pt-6",
  inset: "",
} as const;

const SIZE = {
  md: "text-[20px]",
  lg: "text-[28px] font-light",
} as const;

interface Common {
  label: string;
  value: string;
  sub?: string;
  valueClass?: string;
  subClass?: string;
  tone?: keyof typeof TONE;
  size?: keyof typeof SIZE;
}

type Props = Common &
  (
    | { to: string; hint?: never }
    | { to?: undefined; hint?: { name: string; label: ReactNode } }
  );

export function StatTile({
  label,
  value,
  sub,
  valueClass = "",
  subClass = "",
  tone = "inset",
  size = "md",
  to,
  hint,
}: Props) {
  const body = (
    <>
      <div className="flex min-h-4.5 items-center gap-1.5">
        <span className="text-[12px] leading-none text-muted transition-colors group-hover:text-body">
          {label}
        </span>
        {hint && <InfoHint size={18} name={hint.name} label={hint.label} />}
        {to && <Icon.open size={14} className="text-muted" />}
      </div>
      <div
        className={`font-mono leading-none tracking-tight ${SIZE[size]} ${valueClass}`}
      >
        {value}
      </div>
      {sub && (
        <div className={`text-[12px] leading-snug text-muted ${subClass}`}>
          {sub}
        </div>
      )}
    </>
  );

  const shell = `flex min-w-0 flex-col gap-2 ${TONE[tone]}`;

  if (!to) return <div className={shell}>{body}</div>;

  return (
    <Link to={to} className={`group ${shell}`}>
      {body}
    </Link>
  );
}
