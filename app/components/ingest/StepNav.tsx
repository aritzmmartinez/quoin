import { useCopy } from "~/lib";

import { StepIndicator } from "../ui/StepIndicator";

export const STAGES = ["file", "mapping", "prices", "done"] as const;

export type Stage = (typeof STAGES)[number];

export function StepNav({
  stage,
  reached,
  onGo,
  disabled,
}: {
  stage: Stage;
  reached: Stage;
  onGo: (stage: Stage) => void;
  disabled: boolean;
}) {
  const copy = useCopy().ingest;
  return (
    <StepIndicator
      steps={STAGES.map((key) => ({ key, label: copy.steps[key] }))}
      current={stage}
      reached={reached}
      onGo={onGo}
      disabled={disabled}
    />
  );
}
