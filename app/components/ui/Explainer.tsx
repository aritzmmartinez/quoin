import type { ReactNode } from "react";

const TONE = {
  intro: "text-[13px] leading-relaxed text-muted",
  notice:
    "rounded-[18px] bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-body",
  footnote: "text-[12px] leading-relaxed text-muted",
} as const;

export function Explainer({
  tone = "intro",
  className = "",
  children,
}: {
  tone?: keyof typeof TONE;
  className?: string;
  children: ReactNode;
}) {
  return (
    <p className={`max-w-[70ch] ${TONE[tone]} ${className}`}>{children}</p>
  );
}
