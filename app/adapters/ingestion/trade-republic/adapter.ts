import type { LedgerRepository } from "~/core/ports";

import {
  BatchBuilder,
  persistBatch,
  rowErrorReason,
  type ImportSummary,
  type MappedBatch,
} from "../ingest";
import { rateLookupFor, type RateBookLoader } from "../fx";
import { mapRow, mapSavebackPurchase } from "./map";
import {
  parseTradeRepublicCsv,
  tradeRepublicRowRef,
  type TradeRepublicParsedRow,
} from "./row";
import { pairSavebacks } from "./saveback";

export class TradeRepublicCsvAdapter {
  constructor(
    private readonly ledger: LedgerRepository,
    private readonly zone: string,
    private readonly rates: RateBookLoader | null = null,
  ) {}

  async plan(csv: string): Promise<MappedBatch> {
    const { rows, errors } = parseTradeRepublicCsv(csv);
    const pairs = pairSavebacks(rows);
    const savebackOf = new Map<string, TradeRepublicParsedRow>();
    for (const row of rows) {
      const buy = pairs.get(row.transaction_id);
      if (buy !== undefined && !savebackOf.has(buy)) savebackOf.set(buy, row);
    }

    const builder = new BatchBuilder(
      this.zone,
      await rateLookupFor(
        this.rates,
        rows.map((row) => row.currency),
        this.zone,
      ),
    );
    for (const error of errors) builder.addError(error);
    for (const row of rows) {
      if (pairs.has(row.transaction_id)) continue;
      const saveback = savebackOf.get(row.transaction_id);
      try {
        if (saveback) builder.addOperation(mapSavebackPurchase(row, saveback));
        else builder.add(mapRow(row));
      } catch (error) {
        const reason = rowErrorReason(error);
        const named = (failed: TradeRepublicParsedRow) => ({
          ...tradeRepublicRowRef(failed),
          reason,
        });
        builder.addError(named(row), ...(saveback ? [named(saveback)] : []));
      }
    }
    return builder.build();
  }

  async import(csv: string): Promise<ImportSummary> {
    return persistBatch(this.ledger, await this.plan(csv));
  }
}
