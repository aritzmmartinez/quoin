import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import {
  importRewrite,
  operationKeyOf,
  reconcileLedgerRows,
  type RewritableRow,
} from "../../app/core/domain";

import { contractJson } from "./build";

type Row = RewritableRow & Record<string, string | null>;

export type LedgerRewritesInput =
  | { name: string; kind: "merge"; stored: Row; incoming: Row }
  | { name: string; kind: "import"; stored: Row; incoming: Row }
  | { name: string; kind: "operation"; rows: Row[] };

type ByHand = { arithmetic: string; figures: Record<string, string | null> };

const TR = "TR_CSV";
const KRAKEN = "KRAKEN_CSV";

const interest = (taxWithheld: string, extra: Partial<Row> = {}): Row => ({
  source: TR,
  externalId: "tr-interest-1",
  type: "INTEREST",
  instrumentId: null,
  grossAmount: "4.20",
  taxWithheld,
  funding: "CASH",
  linkId: null,
  ...extra,
});

const buy = (funding: string, extra: Partial<Row> = {}): Row => ({
  source: TR,
  externalId: "tr-buy-1",
  type: "BUY",
  instrumentId: "IE00TEST0401",
  grossAmount: "15.00",
  taxWithheld: "0",
  funding,
  linkId: null,
  ...extra,
});

const cases: (LedgerRewritesInput & { byHand?: ByHand })[] = [
  {
    name: "Two equal versions: nothing to adopt",
    kind: "merge",
    stored: interest("0.80"),
    incoming: interest("0.80"),
  },
  {
    name: "A purchase stored as cash, in kind on the other side: adopt in kind",
    kind: "merge",
    stored: buy("CASH"),
    incoming: buy("IN_KIND"),
    byHand: {
      arithmetic:
        "funding only moves CASH to IN_KIND: the stored side is behind and takes IN_KIND.",
      figures: { kind: "join", "patch.funding": "IN_KIND" },
    },
  },
  {
    name: "A purchase stored in kind, cash on the other side: keep in kind",
    kind: "merge",
    stored: buy("IN_KIND"),
    incoming: buy("CASH"),
    byHand: {
      arithmetic:
        "The stored side is already ahead; nothing changes here and the other side adopts IN_KIND when it merges.",
      figures: { kind: "join" },
    },
  },
  {
    name: "Trade Republic interest stored without its withholding: adopt it",
    kind: "merge",
    stored: interest("0"),
    incoming: interest("0.80"),
    byHand: {
      arithmetic:
        "Interest imported before its withholding was kept says 0; the other side read 0.80 from the file. 0 to a positive amount is the one move the rule allows.",
      figures: { kind: "join", "patch.taxWithheld": "0.80" },
    },
  },
  {
    name: "Trade Republic interest with its withholding against a 0: keep it",
    kind: "merge",
    stored: interest("0.80"),
    incoming: interest("0"),
  },
  {
    name: "A zero written another way is not a withholding: set aside",
    kind: "merge",
    stored: interest("0"),
    incoming: interest("0.00"),
    byHand: {
      arithmetic:
        "Both are zero, so neither side is ahead, and the two strings still differ: no rule covers it.",
      figures: { kind: "set-aside", "fields.0": "taxWithheld" },
    },
  },
  {
    name: "Two different withholdings: set aside",
    kind: "merge",
    stored: interest("0.80"),
    incoming: interest("0.95"),
    byHand: {
      arithmetic:
        "The rule moves 0 forward, never one amount to another; which one is right is a choice.",
      figures: { kind: "set-aside", "fields.0": "taxWithheld" },
    },
  },
  {
    name: "A negative withholding is not one the rule adopts",
    kind: "merge",
    stored: interest("0"),
    incoming: interest("-0.80"),
  },
  {
    name: "Interest from another source: no rule, set aside",
    kind: "merge",
    stored: interest("0", { source: "TEST_CSV" }),
    incoming: interest("0.80", { source: "TEST_CSV" }),
    byHand: {
      arithmetic:
        "Only Trade Republic's interest is known to have been stored at 0 before its withholding was read.",
      figures: { kind: "set-aside", "fields.0": "taxWithheld" },
    },
  },
  {
    name: "A Trade Republic dividend's withholding is not rewritten",
    kind: "merge",
    stored: interest("0", { type: "DIVIDEND", instrumentId: "IE00TEST0401" }),
    incoming: interest("0.80", {
      type: "DIVIDEND",
      instrumentId: "IE00TEST0401",
    }),
  },
  {
    name: "A withholding to adopt beside an amount that differs: the whole row is set aside",
    kind: "merge",
    stored: interest("0"),
    incoming: interest("0.80", { grossAmount: "4.25" }),
    byHand: {
      arithmetic:
        "grossAmount has no rule, so the row is set aside and only that field is named; the withholding is not adopted on its own.",
      figures: { kind: "set-aside", "fields.0": "grossAmount" },
    },
  },
  {
    name: "Rows of another type: set aside",
    kind: "merge",
    stored: interest("0"),
    incoming: interest("0.80", { type: "DIVIDEND" }),
  },
  {
    name: "Re-import: interest stored at 0 takes the file's withholding",
    kind: "import",
    stored: interest("0"),
    incoming: interest("0.80"),
    byHand: {
      arithmetic: "The re-imported row carries 0.80 and the stored one 0.",
      figures: { taxWithheld: "0.80" },
    },
  },
  {
    name: "Re-import: only the rewrite is taken, other differences stay as stored",
    kind: "import",
    stored: interest("0"),
    incoming: interest("0.80", { grossAmount: "4.25" }),
    byHand: {
      arithmetic:
        "An import never rewrites a stored figure; it only moves a field the registry allows forward.",
      figures: { taxWithheld: "0.80" },
    },
  },
  {
    name: "Re-import: a purchase found to be in kind is marked in kind",
    kind: "import",
    stored: buy("CASH"),
    incoming: buy("IN_KIND"),
  },
  {
    name: "Re-import: a file that cuts a saveback pair never moves a purchase back to cash",
    kind: "import",
    stored: buy("IN_KIND"),
    incoming: buy("CASH"),
  },
  {
    name: "Re-import: a withholding already stored is never lowered to 0",
    kind: "import",
    stored: interest("0.80"),
    incoming: interest("0"),
  },
  {
    name: "Operation: a plain row is its own operation",
    kind: "operation",
    rows: [interest("0")],
    byHand: {
      arithmetic: "source::externalId.",
      figures: { "keys.0": "TR_CSV::tr-interest-1" },
    },
  },
  {
    name: "Operation: a Kraken reward's two rows are one",
    kind: "operation",
    rows: [
      {
        source: KRAKEN,
        externalId: "RTESTREWARD1",
        type: "BUY",
        linkId: null,
      },
      {
        source: KRAKEN,
        externalId: "RTESTREWARD1:income",
        type: "DIVIDEND",
        linkId: null,
      },
    ],
    byHand: {
      arithmetic:
        "The reward's acquisition is refid and its income refid:income, with no link between them; both are the refid.",
      figures: {
        "keys.0": "KRAKEN_CSV::RTESTREWARD1",
        "keys.1": "KRAKEN_CSV::RTESTREWARD1",
      },
    },
  },
  {
    name: "Operation: the legs of a Kraken swap are one",
    kind: "operation",
    rows: [
      {
        source: KRAKEN,
        externalId: "RTESTSWAP1:out",
        type: "SELL",
        linkId: "RTESTSWAP1",
      },
      {
        source: KRAKEN,
        externalId: "RTESTSWAP1:in",
        type: "BUY",
        linkId: "RTESTSWAP1",
      },
    ],
    byHand: {
      arithmetic: "Both legs carry the refid as their link.",
      figures: {
        "keys.0": "KRAKEN_CSV::RTESTSWAP1",
        "keys.1": "KRAKEN_CSV::RTESTSWAP1",
      },
    },
  },
  {
    name: "Operation: a Trade Republic saveback pair shares no key and is not joined",
    kind: "operation",
    rows: [
      buy("IN_KIND", { externalId: "tr-saveback-buy-1" }),
      interest("0.12", {
        type: "DIVIDEND",
        externalId: "tr-saveback-1",
        funding: "IN_KIND",
      }),
    ],
    byHand: {
      arithmetic:
        "The purchase and its saveback keep their own transaction ids and no link; nothing in the rows joins them, so each is its own operation.",
      figures: {
        "keys.0": "TR_CSV::tr-saveback-buy-1",
        "keys.1": "TR_CSV::tr-saveback-1",
      },
    },
  },
  {
    name: "Operation: a suffix :income outside Kraken is part of the id",
    kind: "operation",
    rows: [interest("0", { externalId: "tr-interest-1:income" })],
  },
];

export function evaluate(input: LedgerRewritesInput) {
  switch (input.kind) {
    case "merge": {
      const fields = [
        ...new Set([
          ...Object.keys(input.stored),
          ...Object.keys(input.incoming),
        ]),
      ].filter((field) => field !== "source" && field !== "externalId");
      return reconcileLedgerRows(input.stored, input.incoming, fields);
    }
    case "import":
      return importRewrite(input.stored, input.incoming);
    case "operation":
      return { keys: input.rows.map(operationKeyOf) };
  }
}

export const LEDGER_REWRITES_CONTRACT_FILE = fileURLToPath(
  new URL("./ledger-rewrites.json", import.meta.url),
);

export function ledgerRewritesContractJson(): string {
  return contractJson(
    "ledger-rewrites",
    "The only ways a stored ledger row may change without a replacement mark: a field moving forward along a rule of the registry. funding moves CASH to IN_KIND on any row of any source; taxWithheld moves from zero to a positive amount on Trade Republic (source TR_CSV) INTEREST rows only. A missing funding reads CASH and a missing taxWithheld 0; amounts are compared as decimals. merge: two versions of one row compared over every field of the case but source and externalId (a key missing on one side reads as null). If every difference is a rule's, kind is join and patch holds what the stored side adopts (empty when the stored side is already ahead or equal); otherwise kind is set-aside and fields lists, in the order compared, the differences no rule covers, and nothing is adopted. import: a re-imported row against the stored one; the result holds only the rule fields the stored row adopts, and any other difference is ignored. operation: the key of the operation each row belongs to, replaced as one: source::linkId for a linked row, and for a Kraken row (KRAKEN_CSV) an externalId ending in :income is its refid; otherwise source::externalId. Shared with the mobile client: both implementations must reproduce every case. expect is written by running the TypeScript core; byHand.figures, where a case has it, are worked out by hand, its arithmetic says how, and each key is a dotted path into expect.",
    cases.map(({ byHand, ...input }) => ({
      ...input,
      ...(byHand ? { byHand } : {}),
      expect: evaluate(input),
    })),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(LEDGER_REWRITES_CONTRACT_FILE, ledgerRewritesContractJson());
}
