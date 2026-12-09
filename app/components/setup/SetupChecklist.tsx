import type { ReactNode } from "react";
import { Link } from "react-router";

import { type SetupStep, useCopy } from "~/lib";
import { IngestModal } from "../ingest/IngestModal";
import { buttonClass } from "../ui/Button";
import { Icon, type IconComponent } from "../ui/icons";

export function SetupChecklist({
  title,
  body,
  steps,
}: {
  icon?: IconComponent;
  title: string;
  body: string;
  steps: readonly SetupStep[];
}) {
  const t = useCopy();
  const copy = t.setup;
  const done = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done)?.id;

  function action(step: SetupStep): ReactNode {
    const variant = step.id === next ? "primary" : "default";
    switch (step.id) {
      case "trades":
        return <IngestModal variant={variant} size="md" />;
      case "prices":
        return (
          <Go to="/instruments" variant={variant}>
            {copy.steps.prices.action}
          </Go>
        );
      case "target":
        return (
          <Go to="/target" variant={variant}>
            {copy.steps.target.action}
          </Go>
        );
      case "funds":
        return (
          <Go to="/instruments" variant={variant}>
            {copy.steps.funds.action}
          </Go>
        );
    }
  }

  return (
    <div className="flex max-w-205 flex-col gap-12">
      <div className="flex max-w-180 flex-col gap-3">
        <h2 className="text-[22px] font-normal">{title}</h2>
        <p className="text-[15px] leading-relaxed text-muted">{body}</p>
      </div>

      <section className="flex flex-col border-t border-border-subtle pt-6">
        <div className="flex items-center justify-end pb-3">
          <span className="font-mono text-[13px] text-muted">
            {copy.progress(done, steps.length)}
          </span>
        </div>
        <div
          aria-hidden
          className="mb-2 h-1 overflow-hidden rounded-full bg-border-subtle"
        >
          <div
            className="h-full bg-accent"
            style={{ width: `${(done / Math.max(steps.length, 1)) * 100}%` }}
          />
        </div>
        <ol>
          {steps.map((step, index) => (
            <li
              key={step.id}
              className="flex flex-wrap items-center gap-4 border-t border-border-subtle py-4"
            >
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-[13px] ${
                  step.done
                    ? "bg-accent text-on-accent"
                    : "text-muted ring-1 ring-inset ring-border"
                }`}
              >
                {step.done ? (
                  <Icon.check size={16} strokeWidth={2} />
                ) : (
                  index + 1
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span
                  className={`text-[15px] ${step.done ? "text-muted line-through" : "text-text"}`}
                >
                  {copy.steps[step.id].label}
                  <span className="sr-only">
                    {` (${step.done ? copy.done : copy.pending})`}
                  </span>
                </span>
                {step.progress && (
                  <span className="font-mono text-[13px] text-muted">
                    {copy.progress(step.progress.have, step.progress.need)}
                  </span>
                )}
              </span>
              {step.done ? (
                <span aria-hidden className="text-[12px] text-muted">
                  {copy.done}
                </span>
              ) : (
                action(step)
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Go({
  to,
  variant,
  children,
}: {
  to: string;
  variant: "primary" | "default";
  children: ReactNode;
}) {
  return (
    <Link to={to} className={buttonClass(variant)}>
      {children}
    </Link>
  );
}
