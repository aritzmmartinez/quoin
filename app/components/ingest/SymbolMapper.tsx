import { useReducer } from "react";

import type { SymbolCheck } from "~/lib/symbol-check";

import { noDailyHistoryMessage, useCopy, useFormat } from "~/lib";
import { RateConflicts } from "../RateConflicts";
import { Button } from "../ui/Button";
import { postIngest } from "./api";
import {
  canRedownload,
  canSave,
  canVerify,
  checkRequest,
  initialMapper,
  isVerified,
  mapperReducer,
  trimmedSymbol,
} from "./symbol-mapper";

export function SymbolMapper({
  instrumentId,
  stored,
  suggested = null,
  cryptoCode = null,
  saveLabel,
  disabled = false,
  onSave,
  onVerify,
  redownload,
  wide = false,
}: {
  instrumentId: string;
  stored: string | null;
  suggested?: string | null;
  cryptoCode?: string | null;
  saveLabel: string;
  disabled?: boolean;
  onSave: (symbol: string) => Promise<string | null>;
  onVerify?: () => void;
  redownload?: {
    label: (symbol: string) => string;
    run: (symbol: string) => void;
  };
  wide?: boolean;
}) {
  const t = useCopy();
  const copy = t.ingest.map;
  const [state, dispatch] = useReducer(
    mapperReducer,
    stored ?? suggested ?? "",
    initialMapper,
  );
  const symbol = trimmedSymbol(state);

  async function verify() {
    if (!canVerify(state) || disabled) return;
    dispatch({ type: "verify" });
    onVerify?.();
    const response = await postIngest(t, checkRequest(instrumentId, state));
    if (!response.ok) dispatch({ type: "failed", error: response.error });
    else if (response.step === "check") {
      dispatch({ type: "verified", check: response.check });
    }
  }

  async function save() {
    dispatch({ type: "save" });
    const error = await onSave(symbol);
    dispatch(error ? { type: "failed", error } : { type: "saved" });
  }

  return (
    <div>
      <div className={`flex items-center gap-2 ${wide ? "" : "flex-wrap"}`}>
        <input
          value={state.symbol}
          onChange={(event) =>
            dispatch({ type: "edit", symbol: event.target.value })
          }
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void verify();
            }
          }}
          placeholder={copy.placeholder}
          aria-label={copy.placeholder}
          spellCheck={false}
          className={`rounded-full border border-border bg-transparent px-4 font-mono text-text outline-none focus:border-muted ${
            wide ? "h-11 min-w-0 flex-1 text-[14px]" : "h-9 w-48 text-[13px]"
          }`}
        />
        <Button
          size={wide ? "lg" : "sm"}
          onClick={() => void verify()}
          disabled={!canVerify(state) || disabled}
        >
          {state.busy === "check" ? copy.verifying : copy.verify}
        </Button>
        {wide && symbol === stored ? null : redownload &&
          stored !== null &&
          symbol === stored ? (
          <Button
            size="sm"
            onClick={() => redownload.run(stored)}
            disabled={!canRedownload(state, stored) || disabled}
          >
            {redownload.label(stored)}
          </Button>
        ) : (
          <Button
            size={wide ? "lg" : "sm"}
            onClick={() => void save()}
            disabled={!canSave(state, stored) || disabled}
          >
            {state.busy === "save" ? copy.saving : saveLabel}
          </Button>
        )}
        {!redownload && !wide && stored !== null && stored === symbol && (
          <span className="text-[12px] text-positive">{copy.saved}</span>
        )}
      </div>

      {isVerified(state) && state.check && (
        <CheckDetail check={state.check} cryptoCode={cryptoCode} />
      )}

      {state.error && (
        <p className="mt-2 text-[12px] text-negative">{state.error}</p>
      )}
    </div>
  );
}

function CheckDetail({
  check,
  cryptoCode,
}: {
  check: SymbolCheck;
  cryptoCode: string | null;
}) {
  const {
    formatAmount,
    formatInstant,
    formatPercent,
    formatPrice,
    formatRelativeTime,
  } = useFormat();
  const t = useCopy();
  const copy = t.ingest.map;
  const value = formatAmount(check.impliedValue, check.currency);

  return (
    <div className="mt-3 rounded-[18px] bg-surface-2 px-4 py-3 text-[13px]">
      {check.name && <p className="mb-1 text-text">{check.name}</p>}
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <span className="text-muted">
          {copy.price}{" "}
          <span className="font-mono tabular-nums text-text">
            {formatPrice(check.price, check.currency)}
          </span>
        </span>
        {!check.closed && (
          <span className="text-muted">
            {copy.impliedValue}{" "}
            <span className="font-mono tabular-nums text-text">{value}</span>
          </span>
        )}
        <span className="text-muted">{formatRelativeTime(check.asOf)}</span>
      </div>
      {check.rateSeries === "published" && (
        <p className="mt-1 text-muted">{t.fx.quotedIn(check.currency)}</p>
      )}
      {check.rateSeries === "none" && (
        <p className="mt-1 text-negative">
          {t.fx.noRateSeries(check.currency)}
        </p>
      )}
      {check.rateSeries === "unavailable" && (
        <p className="mt-1 text-negative">{t.fx.sync.unavailable}</p>
      )}
      {!check.dailyHistory && (
        <p className="mt-1 text-negative">
          {noDailyHistoryMessage(t, cryptoCode)}
        </p>
      )}
      {!check.fresh && <p className="mt-1 text-negative">{copy.stale}</p>}

      {check.trades.length > 0 && (
        <div className="mt-2">
          <p className="text-muted">{copy.trades}</p>
          <ul className="mt-1 space-y-0.5 font-mono tabular-nums">
            {check.trades.map((trade) => (
              <li
                key={trade.ts}
                className={trade.off ? "text-negative" : "text-text"}
              >
                {copy.tradeLine(
                  formatInstant(trade.ts),
                  formatPrice(trade.traded),
                  formatPrice(trade.close),
                  formatPercent(trade.deviation, 1, { signed: true }),
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {check.tradesOff && (
        <p className="mt-1 text-negative">{copy.tradesOff}</p>
      )}
      {check.tradesAsked > 0 &&
        check.trades.length === 0 &&
        check.dailyHistory &&
        (check.rateSeries === "base" || check.rateSeries === "published") && (
          <p className="mt-1 text-muted">{copy.noTrades}</p>
        )}
      <RateConflicts conflicts={check.rateConflicts} className="mt-2" />
    </div>
  );
}
