import { Link } from "react-router";

import { isUnsupportedResidence, useCopy, useFormat } from "~/lib";
import { Button, buttonClass } from "./Button";
import { ErrorState } from "./ErrorState";
import { Icon } from "./icons";

export function ErrorBoundary({ error }: { error: unknown }) {
  const { formatClock } = useFormat();
  const t = useCopy();
  const copy = t.portfolio.error;

  if (isUnsupportedResidence(error)) {
    return (
      <ErrorState
        icon={Icon.alert}
        title={t.unsupportedResidence.title}
        body={t.unsupportedResidence.body}
      />
    );
  }

  return (
    <ErrorState
      icon={Icon.alert}
      title={copy.title}
      body={copy.body}
      footnote={copy.lastAttempt(formatClock())}
    >
      <Button variant="primary" onClick={() => window.location.reload()}>
        <Icon.sync size={16} />
        {copy.retry}
      </Button>
      <Link to="/instruments" className={buttonClass()}>
        {copy.sources}
      </Link>
    </ErrorState>
  );
}
