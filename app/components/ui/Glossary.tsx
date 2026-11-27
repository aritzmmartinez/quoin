import { useRef, useState } from "react";

import { filterBySearch, useCopy } from "~/lib";

import { Button } from "./Button";
import { Icon } from "./icons";
import { Modal } from "./Modal";

export function Glossary({
  variant = "icon",
  className = "",
}: {
  variant?: "icon" | "nav";
  className?: string;
}) {
  const t = useCopy();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const open = () => dialog.current?.showModal();
  const terms = filterBySearch(t.glossary.terms, query, (entry) => [
    entry.term,
    entry.short,
    entry.detail,
  ]);

  return (
    <>
      {variant === "nav" ? (
        <button
          type="button"
          onClick={open}
          aria-label={t.glossary.title}
          className={className}
        >
          <Icon.glossary size={20} className="shrink-0" />
          <span>{t.glossary.title}</span>
        </button>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          onClick={open}
          aria-label={t.glossary.open}
        >
          <Icon.glossary size={20} />
        </Button>
      )}

      <Modal
        ref={dialog}
        variant="side"
        title={t.glossary.title}
        onClose={() => setQuery("")}
      >
        <div className="flex flex-col gap-4">
          <label className="flex h-11 items-center gap-2.5 rounded-full border border-border px-4 text-muted focus-within:border-muted">
            <Icon.search size={18} className="shrink-0" />
            <span className="sr-only">{t.glossary.search}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.glossary.search}
              className="min-w-0 flex-1 bg-transparent text-[14px] text-text outline-none"
            />
          </label>

          {terms.length === 0 ? (
            <p role="status" className="py-6 text-[14px] text-muted">
              {t.glossary.noResults}
            </p>
          ) : (
            <ul>
              {terms.map((entry) => (
                <li
                  key={entry.term}
                  className="border-t border-border-subtle first:border-t-0"
                >
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="text-[15px] text-text">
                          {entry.term}
                        </span>
                        <span className="text-[13px] text-muted group-open:hidden">
                          {entry.short}
                        </span>
                      </span>
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-muted">
                        <Icon.chevronDown
                          size={16}
                          className="transition-transform group-open:rotate-180"
                        />
                      </span>
                    </summary>
                    <p className="pb-5 pr-12 text-[14px] leading-relaxed text-body">
                      {entry.detail}
                    </p>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </>
  );
}
