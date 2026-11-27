import { useCopy } from "~/lib";

import {
  usePriceRefresh,
  type PriceRefreshTarget,
} from "../settings/use-price-refresh";
import { Button } from "../ui/Button";
import { Icon } from "../ui/icons";

export type SyncPricesTarget = PriceRefreshTarget;

export function SyncPricesButton({
  targets,
  unmapped,
}: {
  targets: readonly SyncPricesTarget[];
  unmapped: { open: number; closed: number };
}) {
  const t = useCopy();
  const { refresh, busy } = usePriceRefresh(targets, unmapped);

  return (
    <Button onClick={refresh} disabled={busy}>
      <Icon.sync size={16} className={busy ? "animate-spin" : undefined} />
      {t.instruments.sync.action}
    </Button>
  );
}
