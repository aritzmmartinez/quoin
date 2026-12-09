import { useEffect, useRef, useState } from "react";

import { useCopy } from "~/lib";

import { NoteLink } from "./NoteLink";

const CLAMP = { 2: "line-clamp-2", 3: "line-clamp-3" } as const;

export function ClampedNote({
  note,
  title,
  lines,
  className = "text-[14px] leading-relaxed text-body",
}: {
  note: string;
  title: string;
  lines: keyof typeof CLAMP;
  className?: string;
}) {
  const t = useCopy();
  const text = useRef<HTMLParagraphElement>(null);
  const [clamped, setClamped] = useState(false);

  useEffect(() => {
    const node = text.current;
    if (node) setClamped(node.scrollHeight > node.clientHeight + 1);
  }, [note]);

  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <p
        ref={text}
        className={`${CLAMP[lines]} whitespace-pre-line ${className}`}
      >
        {note}
      </p>
      {clamped && (
        <NoteLink
          title={t.target.readNote}
          dialogTitle={title}
          className="text-[13px] text-muted"
        >
          <p className="whitespace-pre-line text-[14px] leading-relaxed text-body">
            {note}
          </p>
        </NoteLink>
      )}
    </div>
  );
}
