import { useEffect, useRef } from "react";
import { useFetcher } from "react-router";

import { useCopy } from "~/lib";
import { Button } from "../ui/Button";
import { DatePicker } from "../ui/DatePicker";

const FIELD =
  "h-9 w-full rounded-full border border-border bg-transparent px-4 text-[14px] text-text outline-none focus:border-muted";

export const TARGET_FORM_ID = "target-form";

export function TargetForm({
  defaultLines = "",
  today,
  onSaved,
}: {
  defaultLines?: string;
  today: string;
  onSaved?: () => void;
}) {
  const t = useCopy();
  const copy = t.target.form;
  const fetcher = useFetcher<{ ok: boolean; error?: string }>({
    key: TARGET_FORM_ID,
  });
  const error = fetcher.data?.ok === false ? fetcher.data.error : undefined;
  const wasBusy = useRef(false);

  useEffect(() => {
    const busy = fetcher.state !== "idle";
    if (wasBusy.current && !busy && fetcher.data?.ok) onSaved?.();
    wasBusy.current = busy;
  }, [fetcher.state, fetcher.data, onSaved]);

  return (
    <fetcher.Form
      id={TARGET_FORM_ID}
      method="post"
      className="flex flex-col gap-5"
    >
      <input type="hidden" name="intent" value="create" />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-[12px] text-muted">
          {copy.name}
          <input
            name="name"
            required
            placeholder={copy.namePlaceholder}
            className={FIELD}
          />
        </label>

        <div className="flex flex-col gap-1.5 text-[12px] text-muted">
          {copy.activeFrom}
          <DatePicker
            name="activeFrom"
            label={copy.activeFrom}
            defaultValue={today}
            required
          />
        </div>
      </div>

      <label className="flex flex-col gap-1.5 text-[12px] text-muted">
        {copy.note}
        <input
          name="note"
          placeholder={copy.notePlaceholder}
          className={FIELD}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[12px] text-muted">
        {copy.lines}
        <textarea
          name="lines"
          required
          rows={8}
          defaultValue={defaultLines}
          placeholder={copy.linesPlaceholder}
          className="w-full rounded-[18px] border border-border bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed text-text outline-none focus:border-muted"
        />
        <span className="text-[12px] leading-relaxed">{copy.linesHint}</span>
      </label>

      {error && <p className="text-[13px] text-negative">{error}</p>}
    </fetcher.Form>
  );
}

export function TargetSubmit() {
  const copy = useCopy().target.form;
  const fetcher = useFetcher({ key: TARGET_FORM_ID });
  return (
    <Button
      type="submit"
      form={TARGET_FORM_ID}
      variant="primary"
      disabled={fetcher.state !== "idle"}
    >
      {copy.submit}
    </Button>
  );
}
