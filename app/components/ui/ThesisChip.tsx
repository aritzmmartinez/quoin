import type { Thesis } from "~/core/domain";
import { useCopy } from "~/lib";

export function ThesisChip({ thesis }: { thesis: Thesis }) {
  const { labels } = useCopy();

  if (thesis === "CORE") return null;

  return (
    <span
      title={labels.thesisDescription[thesis]}
      className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted"
    >
      {labels.thesis[thesis]}
    </span>
  );
}
