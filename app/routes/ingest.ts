import { z } from "zod";

import type { Route } from "./+types/ingest";

import { MarketDataUnavailableError } from "~/core/ports";
import { describeFailure } from "~/lib/describe-failure";
import { isHistoryRange } from "~/lib/prices-backfill";
import {
  IngestError,
  checkQuoteSymbol,
  commitIngest,
  fillPrices,
  mapQuoteSymbol,
  previewIngest,
  replaceHistory,
} from "~/lib/ingest.server";
import type {
  IngestPreview,
  IngestResult,
  PriceFillResult,
} from "~/lib/ingest";
import type { RateConflict } from "~/lib/fx-sync";
import type { ReplaceOutcome } from "~/lib/price-history";
import type { SymbolCheck } from "~/lib/symbol-check";

import { copyFor, parseLocale, replaceFailureMessage } from "~/lib";

const csvForm = z.object({ csv: z.string().min(1) });
const symbolForm = z.object({
  instrumentId: z.string().min(1),
  symbol: z.string().trim().min(1),
});
const replaceForm = symbolForm.extend({
  range: z.string().refine(isHistoryRange),
});
const fillForm = z.object({
  instrumentIds: z.string(),
  range: z.string().refine(isHistoryRange),
});

export type IngestResponse =
  | ({ ok: true; step: "preview" } & IngestPreview)
  | ({ ok: true; step: "commit" } & IngestResult)
  | { ok: true; step: "check"; check: SymbolCheck }
  | {
      ok: true;
      step: "map";
      instrumentId: string;
      rateConflicts: RateConflict[];
    }
  | ({ step: "replace" } & Extract<ReplaceOutcome, { ok: true }>)
  | ({ ok: true; step: "fill" } & PriceFillResult)
  | { ok: false; error: string };

function fail(error: string, status = 400): Response {
  return Response.json({ ok: false, error } satisfies IngestResponse, {
    status,
  });
}

export async function action({ request }: Route.ActionArgs) {
  const locale = parseLocale(request.headers.get("Cookie"));
  const t = copyFor(locale);
  const form = Object.fromEntries(await request.formData());

  try {
    switch (form.intent) {
      case "preview": {
        const parsed = csvForm.safeParse(form);
        if (!parsed.success) return fail(t.ingest.unreadable);
        const preview = await previewIngest(locale, parsed.data.csv);
        return Response.json({
          ok: true,
          step: "preview",
          ...preview,
        } satisfies IngestResponse);
      }

      case "commit": {
        const parsed = csvForm.safeParse(form);
        if (!parsed.success) return fail(t.ingest.unreadable);
        const result = await commitIngest(locale, parsed.data.csv);
        return Response.json({
          ok: true,
          step: "commit",
          ...result,
        } satisfies IngestResponse);
      }

      case "check": {
        const parsed = symbolForm.safeParse(form);
        if (!parsed.success) return fail(t.ingest.map.invalid);
        const check = await checkQuoteSymbol(
          t,
          parsed.data.instrumentId,
          parsed.data.symbol,
        );
        return Response.json({
          ok: true,
          step: "check",
          check,
        } satisfies IngestResponse);
      }

      case "map": {
        const parsed = symbolForm.safeParse(form);
        if (!parsed.success) return fail(t.ingest.map.invalid);
        const rateConflicts = await mapQuoteSymbol(
          t,
          parsed.data.instrumentId,
          parsed.data.symbol,
        );
        return Response.json({
          ok: true,
          step: "map",
          instrumentId: parsed.data.instrumentId,
          rateConflicts,
        } satisfies IngestResponse);
      }

      case "replace": {
        const parsed = replaceForm.safeParse(form);
        if (!parsed.success) return fail(t.ingest.map.invalid);
        const outcome = await replaceHistory(
          parsed.data.instrumentId,
          parsed.data.symbol,
          parsed.data.range,
        );
        if (!outcome.ok) return fail(replaceFailureMessage(t, outcome));
        return Response.json({
          step: "replace",
          ...outcome,
        } satisfies IngestResponse);
      }

      case "fill": {
        const parsed = fillForm.safeParse(form);
        if (!parsed.success) return fail(t.ingest.prices.invalid);
        const ids = parsed.data.instrumentIds
          .split(",")
          .map((id) => id.trim())
          .filter((id) => id !== "");
        let result: PriceFillResult;
        try {
          result = await fillPrices(ids, parsed.data.range);
        } catch (error) {
          if (error instanceof MarketDataUnavailableError) throw error;
          console.error("Price fill stopped", error);
          return fail(t.common.halted(describeFailure(error)), 500);
        }
        return Response.json({
          ok: true,
          step: "fill",
          ...result,
        } satisfies IngestResponse);
      }

      default:
        return fail(t.ingest.unreadable);
    }
  } catch (error) {
    if (error instanceof IngestError) return fail(error.message);
    if (error instanceof MarketDataUnavailableError) {
      console.error(
        "The price source could not be reached",
        error.symbol,
        error.status,
        error.cause,
      );
      return fail(t.common.marketDataUnavailable, 503);
    }
    console.error("Ingest action failed", error);
    return fail(t.ingest.failed, 500);
  }
}
