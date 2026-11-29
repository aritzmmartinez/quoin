import { useCopy } from "~/lib";
import { IngestModal } from "../ingest/IngestModal";
import { EmptyState } from "../ui/EmptyState";
import { Icon } from "../ui/icons";

export function PortfolioEmpty() {
  const t = useCopy();
  return (
    <EmptyState
      icon={Icon.portfolio}
      title={t.portfolio.empty.title}
      body={t.portfolio.empty.body}
    >
      <IngestModal variant="primary" size="md" />
    </EmptyState>
  );
}
