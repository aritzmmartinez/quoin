import type { ReactNode } from "react";

import type { IconComponent } from "./icons";

const TONES = {
  negative: "bg-negative/12 text-negative",
  neutral: "border border-border bg-surface-2 text-body",
} as const;

const FRAMES = {
  shell: "min-h-[calc(100dvh-var(--spacing-header)-4rem)]",
  viewport: "min-h-dvh",
  card: "",
} as const;

export interface ErrorStateProps {
  icon: IconComponent;
  tone?: keyof typeof TONES;
  frame?: keyof typeof FRAMES;
  title: string;
  body: string;
  footnote?: string;
  children?: ReactNode;
}

export function ErrorState({
  icon: Icon,
  tone = "negative",
  frame = "shell",
  title,
  body,
  footnote,
  children,
}: ErrorStateProps) {
  return (
    <div
      className={`flex ${FRAMES[frame]} flex-col items-center justify-center gap-4 px-6 py-16 text-center`}
    >
      <span
        className={`flex size-13 items-center justify-center rounded-full ${TONES[tone]}`}
      >
        <Icon size={24} />
      </span>

      <div className="flex max-w-105 flex-col gap-2">
        <span className="text-[20px] font-normal tracking-[-0.01em]">
          {title}
        </span>
        <span className="text-pretty text-[14px] leading-relaxed text-muted">
          {body}
        </span>
      </div>

      {children && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {children}
        </div>
      )}

      {footnote && (
        <span
          suppressHydrationWarning
          className="font-mono text-[12px] text-muted"
        >
          {footnote}
        </span>
      )}
    </div>
  );
}
