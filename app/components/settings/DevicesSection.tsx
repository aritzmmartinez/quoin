import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";

import { Button } from "~/components/ui/Button";
import { Icon } from "~/components/ui/icons";
import { Modal, ModalActions } from "~/components/ui/Modal";
import {
  formatCountdown,
  parsePort,
  parseServerName,
  summarizeLastSync,
  useCopy,
  useFormat,
  type Copy,
  type DeviceView,
  type DevicesError,
  type DevicesPoll,
  type DevicesResponse,
  type DevicesView,
} from "~/lib";
import type { PairingState } from "~/lib/sync-pairing";

import { SettingRow as Row } from "./SettingRow";

const ENDPOINT = "/api/devices";
const POLL_MS = 1000;
const LIST_REFRESH_MS = 15_000;
const FIELD =
  "h-9 w-52 max-w-full rounded-full border border-border bg-transparent px-4 text-[14px] text-text outline-none focus:border-muted";

type DevicesCopy = Copy["settings"]["devices"];

function errorText(
  copy: DevicesCopy,
  response: DevicesResponse | undefined,
): string | null {
  if (!response || response.ok) return null;
  const texts: Record<DevicesError, string> = {
    "invalid-host": copy.address.invalidHost,
    "invalid-port": copy.address.invalidPort,
    "invalid-name": copy.name.invalid,
    "need-address": copy.pair.needAddress,
    "port-unavailable": copy.pair.portUnavailable(response.port ?? 0),
    refused: copy.refused,
  };
  return texts[response.error];
}

function Failure({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <span role="alert" className="text-[12px] text-negative">
      {text}
    </span>
  );
}

function useSavedToast(data: DevicesResponse | undefined, text: string) {
  const latest = useRef(text);
  latest.current = text;
  useEffect(() => {
    if (data?.ok) toast.success(latest.current);
  }, [data]);
}

function useLiveDevices(initial: DeviceView[]): DeviceView[] {
  const fetcher = useFetcher<DevicesPoll>();
  const load = useRef(fetcher.load);
  load.current = fetcher.load;
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void load.current(ENDPOINT);
    };
    const timer = setInterval(refresh, LIST_REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return fetcher.data?.devices ?? initial;
}

export function DevicesSection({ view }: { view: DevicesView }) {
  const copy = useCopy().settings.devices;
  const devices = useLiveDevices(view.devices);

  return (
    <>
      <NameForm copy={copy} view={view} />
      <HostForm copy={copy} view={view} />
      <PortForm copy={copy} view={view} />
      <Pairing copy={copy} />
      <DeviceList copy={copy} devices={devices} />
    </>
  );
}

function FieldForm({
  intent,
  dirty,
  saved,
  label,
  hint,
  children,
  copy,
}: {
  intent: string;
  dirty: boolean;
  saved: string;
  label: string;
  hint: string;
  children: ReactNode;
  copy: DevicesCopy;
}) {
  const fetcher = useFetcher<DevicesResponse>();
  useSavedToast(fetcher.data, saved);
  return (
    <fetcher.Form
      method="post"
      action={ENDPOINT}
      className="not-first:border-t not-first:border-border-subtle"
    >
      <input type="hidden" name="intent" value={intent} />
      <Row
        label={label}
        hint={hint}
        detail={<Failure text={errorText(copy, fetcher.data)} />}
      >
        <div className="flex flex-wrap items-center gap-2">
          {children}
          <Button type="submit" disabled={!dirty || fetcher.state !== "idle"}>
            {copy.address.save}
          </Button>
        </div>
      </Row>
    </fetcher.Form>
  );
}

function NameForm({ copy, view }: { copy: DevicesCopy; view: DevicesView }) {
  const [name, setName] = useState(view.name ?? "");
  return (
    <FieldForm
      intent="save-name"
      dirty={parseServerName(name) !== view.name}
      saved={copy.saved.name}
      label={copy.name.label}
      hint={copy.name.hint}
      copy={copy}
    >
      <input
        name="name"
        aria-label={copy.name.label}
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder={view.defaultName}
        className={FIELD}
      />
    </FieldForm>
  );
}

function HostForm({ copy, view }: { copy: DevicesCopy; view: DevicesView }) {
  const { host: text } = copy.address;
  const shown = view.host ?? view.proposals[0] ?? "";
  const [host, setHost] = useState(shown);
  return (
    <FieldForm
      intent="save-host"
      dirty={host.trim() !== shown}
      saved={copy.saved.host}
      label={text.label}
      hint={view.proposals.length === 0 ? text.hintManual : text.hint}
      copy={copy}
    >
      <input
        name="host"
        aria-label={text.label}
        list="sync-host-proposals"
        value={host}
        onChange={(event) => setHost(event.target.value)}
        placeholder={text.placeholder}
        className={`${FIELD} font-mono`}
      />
      <datalist id="sync-host-proposals">
        {view.proposals.map((proposal) => (
          <option key={proposal} value={proposal} />
        ))}
      </datalist>
    </FieldForm>
  );
}

function PortForm({ copy, view }: { copy: DevicesCopy; view: DevicesView }) {
  const { port: text } = copy.address;
  const [port, setPort] = useState(String(view.port));
  return (
    <FieldForm
      intent="save-port"
      dirty={parsePort(port) !== view.port}
      saved={copy.saved.port}
      label={text.label}
      hint={
        view.database
          ? `${text.hint} · ${text.database(view.database.path, view.database.kind)}`
          : text.hint
      }
      copy={copy}
    >
      <input
        name="port"
        aria-label={text.label}
        inputMode="numeric"
        value={port}
        onChange={(event) => setPort(event.target.value)}
        className="h-9 w-28 rounded-full border border-border bg-transparent px-4 font-mono text-[14px] text-text outline-none focus:border-muted"
      />
    </FieldForm>
  );
}

const isOpen = (state: PairingState) =>
  state.status === "waiting" || state.status === "confirming";

function Pairing({ copy }: { copy: DevicesCopy }) {
  const act = useFetcher<DevicesResponse>();
  const poll = useFetcher<DevicesPoll>();
  const pollLoad = useRef(poll.load);
  pollLoad.current = poll.load;
  const [state, setState] = useState<PairingState>({ status: "idle" });
  const [session, setSession] = useState<{
    svg: string;
    deadline: number;
  } | null>(null);
  const [now, setNow] = useState(0);

  const response = act.data;
  useEffect(() => {
    if (!response?.ok) return;
    if (response.pairing) {
      const current = Date.now();
      setNow(current);
      setSession({
        svg: response.pairing.svg,
        deadline: current + response.pairing.expiresInMs,
      });
    }
    const next = response.state;
    if (!next) return;
    setState(next);
    if (next.status === "paired") toast.success(copy.pair.done(next.name));
    if (next.status === "rejected") toast(copy.pair.rejected);
  }, [response, copy]);

  const polled = poll.data?.state;
  useEffect(() => {
    if (polled) setState(polled);
  }, [polled]);

  const open = isOpen(state);
  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      void pollLoad.current(ENDPOINT);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [open]);

  const send = (intent: string) =>
    void act.submit({ intent }, { method: "post", action: ENDPOINT });

  const busy = act.state !== "idle";
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = open || state.status === "expired";
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (shown && !element.open) element.showModal();
    if (!shown && element.open) element.close();
  }, [shown]);

  return (
    <>
      <Row
        label={copy.pair.start}
        detail={<Failure text={errorText(copy, response)} />}
      >
        <Button
          variant="primary"
          disabled={busy || open}
          onClick={() => send("pair-start")}
        >
          <Icon.pair size={16} />
          {copy.pair.start}
        </Button>
      </Row>
      <Modal
        ref={dialog}
        title={copy.pair.start}
        description={copy.pair.scan}
        width="md"
        onCloseAttempt={() => {
          if (open) send("pair-cancel");
          else setState({ status: "idle" });
          return true;
        }}
        footer={
          state.status === "confirming" ? (
            <ModalActions>
              <Button
                variant="dangerOutline"
                disabled={busy}
                onClick={() => send("pair-reject")}
              >
                {copy.pair.reject}
              </Button>
              <Button
                variant="primary"
                disabled={busy}
                onClick={() => send("pair-confirm")}
              >
                {copy.pair.confirm}
              </Button>
            </ModalActions>
          ) : state.status === "expired" ? (
            <ModalActions>
              <Button
                variant="primary"
                disabled={busy}
                onClick={() => send("pair-start")}
              >
                {copy.pair.again}
              </Button>
            </ModalActions>
          ) : (
            <ModalActions>
              <Button variant="ghost" onClick={() => send("pair-cancel")}>
                {copy.pair.cancel}
              </Button>
            </ModalActions>
          )
        }
      >
        <div className="flex flex-col items-center gap-5">
          <Failure text={errorText(copy, response)} />
          {state.status === "waiting" && session && (
            <>
              <div
                role="img"
                aria-label={copy.pair.qrLabel}
                className="w-60 rounded-[18px] bg-white p-3"
                dangerouslySetInnerHTML={{ __html: session.svg }}
              />
              <span className="rounded-full border border-border px-3 py-1 font-mono text-[13px] text-muted">
                {copy.pair.expiresIn(formatCountdown(session.deadline - now))}
              </span>
            </>
          )}
          {state.status === "confirming" && (
            <div className="flex w-full flex-col gap-3">
              <p className="text-[16px] text-text">
                {copy.pair.confirmTitle(state.name)}
              </p>
              <p className="text-[14px] text-body">{copy.pair.confirmBody}</p>
              <div className="flex flex-col items-center gap-2 rounded-[18px] bg-surface-2 py-5">
                <span className="text-[12px] text-muted">{copy.pair.code}</span>
                <span className="font-mono text-[36px] font-light tracking-[0.2em] text-text">
                  {state.code}
                </span>
              </div>
            </div>
          )}
          {state.status === "expired" && (
            <p role="status" className="text-[14px] text-muted">
              {copy.pair.expired}
            </p>
          )}
          {(state.status === "waiting" || state.status === "confirming") && (
            <ol className="flex w-full flex-col gap-3">
              {copy.pair.steps.map((step, index) => {
                const current =
                  state.status === "confirming" ? index === 2 : index < 2;
                return (
                  <li key={step.title} className="flex items-start gap-3">
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full border font-mono text-[12px] ${
                        current
                          ? "border-accent bg-accent text-on-accent"
                          : "border-border text-muted"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span
                        className={`text-[14px] ${current ? "text-text" : "text-muted"}`}
                      >
                        {step.title}
                      </span>
                      <span className="text-[13px] text-muted">
                        {step.body}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </Modal>
    </>
  );
}

function DeviceList({
  copy,
  devices,
}: {
  copy: DevicesCopy;
  devices: readonly DeviceView[];
}) {
  const format = useFormat();
  const fetcher = useFetcher<DevicesResponse>();
  const dialog = useRef<HTMLDialogElement>(null);
  const [revoking, setRevoking] = useState<DeviceView | null>(null);
  useSavedToast(fetcher.data, copy.saved.revoked(revoking?.name ?? ""));

  if (devices.length === 0) {
    return (
      <p className="border-t border-border-subtle py-4 text-[13px] text-muted">
        {copy.list.empty}
      </p>
    );
  }

  return (
    <>
      {devices.map((device) => {
        const summary = summarizeLastSync(device.lastCounts, copy.counts);
        return (
          <Row
            key={device.deviceId}
            label={device.name}
            hint={copy.list.pairedAt(format.formatInstant(device.pairedAt))}
            detail={
              <>
                <span
                  className="text-[12px] text-muted"
                  title={
                    device.lastSyncAt
                      ? format.formatInstant(device.lastSyncAt)
                      : undefined
                  }
                >
                  {device.lastSyncAt
                    ? copy.list.lastSync(
                        format.formatRelativeTime(device.lastSyncAt),
                        device.lastAddress ?? "",
                      )
                    : copy.list.neverSynced}
                </span>
                {device.lastSyncAt && (
                  <span className="text-[12px] text-muted">
                    {summary.changes.join(", ")}
                  </span>
                )}
                {summary.failedPrices > 0 && (
                  <span className="text-[12px] text-negative">
                    {copy.failedPrices(summary.failedPrices)}
                  </span>
                )}
                {summary.failedRates > 0 && (
                  <span className="text-[12px] text-negative">
                    {copy.failedRates(summary.failedRates)}
                  </span>
                )}
              </>
            }
          >
            <Button
              variant="dangerOutline"
              onClick={() => {
                setRevoking(device);
                dialog.current?.showModal();
              }}
            >
              {copy.list.revoke}
            </Button>
          </Row>
        );
      })}
      <Modal
        ref={dialog}
        title={copy.list.revoke}
        width="sm"
        icon={
          <span className="flex size-13 items-center justify-center rounded-full bg-negative/12 text-negative">
            <Icon.unpair size={24} />
          </span>
        }
        footer={
          <ModalActions>
            <Button variant="ghost" onClick={() => dialog.current?.close()}>
              {copy.pair.cancel}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (revoking) {
                  void fetcher.submit(
                    { intent: "revoke", deviceId: revoking.deviceId },
                    { method: "post", action: ENDPOINT },
                  );
                }
                dialog.current?.close();
              }}
            >
              {copy.list.revoke}
            </Button>
          </ModalActions>
        }
      >
        <p className="text-[14px] leading-relaxed text-body">
          {revoking && copy.list.confirmRevoke(revoking.name)}
        </p>
      </Modal>
    </>
  );
}
