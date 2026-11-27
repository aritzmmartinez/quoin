import { useCopy } from "~/lib";

import { useIpcRefresh } from "../settings/use-ipc-refresh";
import { Button } from "./Button";
import { Icon } from "./icons";

export function IpcSyncButton() {
  const t = useCopy();
  const { refresh, busy } = useIpcRefresh();

  return (
    <Button size="sm" onClick={refresh} disabled={busy}>
      <Icon.sync size={15} className={busy ? "animate-spin" : undefined} />
      {t.basis.sync.action}
    </Button>
  );
}
