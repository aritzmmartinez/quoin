import { useEffect, useRef, useState } from "react";
import { useRevalidator } from "react-router";
import { toast } from "sonner";

import {
  inTurn,
  rangeSince,
  type RateConflict,
  uniqueConflicts,
  useCopy,
} from "~/lib";
import { postIngest } from "../ingest/api";
import { RateConflicts } from "../RateConflicts";
import { Button } from "../ui/Button";
import { Icon } from "../ui/icons";
import { Modal, ModalActions } from "../ui/Modal";

export interface RebuildTarget {
  id: string;
  name: string;
  symbol: string;
  historyStart: string | null;
}

type Step = {
  name: string;
  error: string | null;
  rateConflicts: RateConflict[];
};

export function RebuildHistories({
  targets,
}: {
  targets: readonly RebuildTarget[];
}) {
  const t = useCopy();
  const copy = t.instruments.history;
  const revalidator = useRevalidator();
  const dialog = useRef<HTMLDialogElement>(null);
  const mounted = useRef(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  if (targets.length === 0) return null;

  async function run() {
    dialog.current?.close();
    setBusy(true);
    const total = targets.length;
    const id = toast.loading(copy.rebuilding(1, total));
    let current = 0;

    const steps = await inTurn(
      targets,
      async (target): Promise<Step> => {
        current += 1;
        toast.loading(copy.rebuilding(current, total), {
          id,
          description: target.name,
        });
        const response = await postIngest(t, {
          intent: "replace",
          instrumentId: target.id,
          symbol: target.symbol,
          range: rangeSince(
            target.historyStart ? new Date(target.historyStart) : null,
            new Date(),
          ),
        });
        return {
          name: target.name,
          error: response.ok ? null : response.error,
          rateConflicts:
            response.ok && response.step === "replace"
              ? response.rateConflicts
              : [],
        };
      },
      {
        onError: (_error, target) => ({
          name: target.name,
          error: copy.failed,
          rateConflicts: [],
        }),
        stopped: () => !mounted.current,
      },
    );

    const failed = steps.filter((step) => step.error !== null);
    const conflicts = uniqueConflicts(steps.map((step) => step.rateConflicts));
    const summary = copy.rebuilt(steps.length - failed.length, total);

    if (failed.length === 0 && conflicts.length === 0) {
      toast.success(summary, { id, description: undefined });
    } else {
      (failed.length > 0 ? toast.error : toast.warning)(summary, {
        id,
        duration: Infinity,
        closeButton: true,
        description: (
          <>
            {failed.length > 0 && (
              <>
                <p>{copy.rebuildFailed}</p>
                <ul className="mt-1 list-disc pl-4">
                  {failed.map((step) => (
                    <li key={step.name}>
                      {step.name}: {step.error}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <RateConflicts
              conflicts={conflicts}
              className={failed.length > 0 ? "mt-2" : ""}
            />
          </>
        ),
      });
    }

    if (!mounted.current) return;
    setBusy(false);
    void revalidator.revalidate();
  }

  return (
    <>
      <Button onClick={() => dialog.current?.showModal()} disabled={busy}>
        <Icon.sync size={16} className={busy ? "animate-spin" : undefined} />
        {copy.rebuild}
      </Button>

      <Modal
        ref={dialog}
        title={copy.rebuild}
        width="sm"
        icon={
          <span className="flex size-13 items-center justify-center rounded-full bg-negative/12 text-negative">
            <Icon.sync size={24} />
          </span>
        }
        footer={
          <ModalActions>
            <Button variant="ghost" onClick={() => dialog.current?.close()}>
              {copy.cancel}
            </Button>
            <Button variant="danger" onClick={() => void run()}>
              {copy.confirm}
            </Button>
          </ModalActions>
        }
      >
        <p className="text-[14px] leading-relaxed text-body">
          {copy.rebuildConfirm(targets.length)}
        </p>
      </Modal>
    </>
  );
}
