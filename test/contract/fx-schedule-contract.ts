import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import {
  EcbHold,
  ecbFetchFrom,
  latestEcbDay,
  type StoredSeries,
} from "../../app/core/fx";

import { contractJson } from "./build";

type HoldStep =
  | { kind: "answered"; at: string; currency: string; newest: string | null }
  | { kind: "holds"; at: string; currency: string };

export type FxScheduleInput =
  | { name: string; kind: "latest"; now: string }
  | {
      name: string;
      kind: "fetch-from";
      needed: string;
      firstUse: string | null;
      stored: StoredSeries;
      now: string;
    }
  | { name: string; kind: "hold"; steps: HoldStep[] };

type ByHand = { arithmetic: string; figures: Record<string, string | null> };

const latest = (name: string, now: string, byHand?: ByHand) => ({
  name,
  kind: "latest" as const,
  now,
  ...(byHand ? { byHand } : {}),
});

const cases: (FxScheduleInput & { byHand?: ByHand })[] = [
  latest(
    "A business day one minute before 16:30 in Frankfurt: the day before",
    "2026-11-11T15:29:00Z",
    {
      arithmetic:
        "Winter, CET is UTC+1: 15:29Z is 16:29 in Frankfurt, so 11 November is not out yet and the newest is Tuesday 10.",
      figures: { day: "2026-11-10" },
    },
  ),
  latest(
    "A business day at 16:30 in Frankfurt: that day",
    "2026-11-11T15:30:00Z",
    {
      arithmetic: "15:30Z is 16:30 CET, the moment the day counts as out.",
      figures: { day: "2026-11-11" },
    },
  ),
  latest(
    "Summer, one minute before 16:30 CEST",
    "2026-07-15T14:29:00Z",
  ),
  latest("Summer, at 16:30 CEST", "2026-07-15T14:30:00Z", {
    arithmetic: "CEST is UTC+2: 14:30Z is 16:30 in Frankfurt.",
    figures: { day: "2026-07-15" },
  }),
  latest("Saturday: the Friday before", "2026-11-14T12:00:00Z", {
    arithmetic: "14 November 2026 is a Saturday; the last business day is Friday 13.",
    figures: { day: "2026-11-13" },
  }),
  latest("Sunday evening: the Friday before", "2026-11-15T20:00:00Z"),
  latest(
    "Monday before 16:30: still the Friday before",
    "2026-11-16T15:29:00Z",
    {
      arithmetic:
        "16:29 CET on Monday 16: Monday is not out, the day before is Sunday, and the weekend falls back to Friday 13.",
      figures: { day: "2026-11-13" },
    },
  ),
  latest("Monday at 16:30: that Monday", "2026-11-16T15:30:00Z"),
  latest(
    "The Monday after clocks go forward, one minute before 16:30 CEST",
    "2026-03-30T14:29:00Z",
    {
      arithmetic:
        "Clocks went to CEST on Sunday 29 March 2026, so 16:30 on Monday 30 is 14:30Z; 14:29Z is before it and the newest is Friday 27.",
      figures: { day: "2026-03-27" },
    },
  ),
  latest(
    "The Monday after clocks go forward, at 16:30 CEST",
    "2026-03-30T14:30:00Z",
  ),
  latest(
    "The Monday after clocks go back, one minute before 16:30 CET",
    "2026-10-26T15:29:00Z",
  ),
  latest(
    "The Monday after clocks go back, at 16:30 CET",
    "2026-10-26T15:30:00Z",
    {
      arithmetic:
        "Clocks went back to CET on Sunday 25 October 2026, so 16:30 on Monday 26 is 15:30Z again.",
      figures: { day: "2026-10-26" },
    },
  ),
  latest("1 January: the 31 December before", "2027-01-01T18:00:00Z", {
    arithmetic:
      "1 January is a TARGET closing; 31 December 2026 is a Thursday and a business day.",
    figures: { day: "2026-12-31" },
  }),
  latest("1 May: the day before", "2026-05-01T18:00:00Z"),
  latest(
    "Christmas on a Friday: the Wednesday before",
    "2025-12-26T18:00:00Z",
    {
      arithmetic:
        "25 December 2025 is a Thursday and 26 a Friday, both closings; the last business day is Wednesday 24.",
      figures: { day: "2025-12-24" },
    },
  ),
  latest(
    "The Monday after Christmas weekend, before 16:30: 24 December",
    "2026-12-28T09:00:00Z",
    {
      arithmetic:
        "Before 16:30 on Monday 28 the day to place is Sunday 27; 26 is a Saturday and a closing, 25 a Friday and a closing, so 24.",
      figures: { day: "2026-12-24" },
    },
  ),
  latest("Good Friday 2026: Maundy Thursday", "2026-04-03T18:00:00Z"),
  latest("Easter Monday 2026: Maundy Thursday", "2026-04-06T18:00:00Z"),
  latest(
    "The Tuesday after Easter 2026, before 16:30: Maundy Thursday",
    "2026-04-07T09:00:00Z",
    {
      arithmetic:
        "Easter Sunday 2026 is 5 April. Before 16:30 on Tuesday 7 the day to place is Easter Monday 6, a closing; then Sunday, Saturday, Good Friday 3, and Thursday 2.",
      figures: { day: "2026-04-02" },
    },
  ),
  latest("Easter Monday 2025", "2025-04-21T18:00:00Z", {
    arithmetic:
      "Easter Sunday 2025 is 20 April: Good Friday 18 and Easter Monday 21 are closings, so Thursday 17.",
    figures: { day: "2025-04-17" },
  }),
  latest("Good Friday 2027, a week before clocks go forward", "2027-03-26T18:00:00Z"),
  latest(
    "Easter Monday 2027, the day after clocks go forward",
    "2027-03-29T18:00:00Z",
    {
      arithmetic:
        "Easter Sunday 2027 is 28 March, the same day as the change to CEST: Good Friday 26 and Easter Monday 29 are closings, so Thursday 25.",
      figures: { day: "2027-03-25" },
    },
  ),
  latest("Easter Monday 2038, with Easter on 25 April, its latest possible day", "2038-04-26T18:00:00Z", {
    arithmetic:
      "Easter Sunday 2038 is 25 April: Good Friday 23 and Easter Monday 26 are closings, so Thursday 22.",
    figures: { day: "2038-04-22" },
  }),
  latest("Easter Monday 2008, an early Easter still in CET", "2008-03-24T18:00:00Z", {
    arithmetic:
      "Easter Sunday 2008 is 23 March, a week before clocks went forward on 30 March: Good Friday 21 and Easter Monday 24 are closings, so Thursday 20.",
    figures: { day: "2008-03-20" },
  }),
  {
    name: "Nothing stored: ask from the day needed",
    kind: "fetch-from",
    needed: "2026-01-01",
    firstUse: "2026-01-08",
    stored: { first: null, last: null },
    now: "2026-11-11T17:00:00Z",
    byHand: {
      arithmetic: "With no series, the sync starts where the first use needs it.",
      figures: { from: "2026-01-01" },
    },
  },
  {
    name: "A series that holds the newest day published: ask nothing",
    kind: "fetch-from",
    needed: "2026-01-01",
    firstUse: "2026-01-08",
    stored: { first: "2025-12-01", last: "2026-11-11" },
    now: "2026-11-11T17:00:00Z",
    byHand: {
      arithmetic:
        "17:00Z is 18:00 CET, after 16:30: the newest day out is 11 November, which is stored.",
      figures: { from: null },
    },
  },
  {
    name: "Before 16:30, a series that holds the day before: ask nothing",
    kind: "fetch-from",
    needed: "2026-01-01",
    firstUse: "2026-01-08",
    stored: { first: "2025-12-01", last: "2026-11-10" },
    now: "2026-11-11T09:00:00Z",
  },
  {
    name: "Monday morning with Friday stored: ask nothing",
    kind: "fetch-from",
    needed: "2026-10-01",
    firstUse: "2026-10-08",
    stored: { first: "2026-10-01", last: "2026-11-13" },
    now: "2026-11-16T08:00:00Z",
  },
  {
    name: "A series behind the schedule: ask from its last day stored",
    kind: "fetch-from",
    needed: "2026-01-01",
    firstUse: "2026-01-08",
    stored: { first: "2025-12-01", last: "2026-11-10" },
    now: "2026-11-11T17:00:00Z",
    byHand: {
      arithmetic:
        "11 November is out and only 10 is stored, so the sync restarts from 10, the last day it has.",
      figures: { from: "2026-11-10" },
    },
  },
  {
    name: "A first use before the stored series: ask from the day needed, even when up to date",
    kind: "fetch-from",
    needed: "2025-10-01",
    firstUse: "2025-10-08",
    stored: { first: "2025-12-01", last: "2026-11-11" },
    now: "2026-11-11T17:00:00Z",
    byHand: {
      arithmetic:
        "A purchase on 8 October 2025 was imported after the series starting 1 December was stored: the series must reach back, newest day or not.",
      figures: { from: "2025-10-01" },
    },
  },
  {
    name: "A code given by hand and not in use, up to date: ask nothing",
    kind: "fetch-from",
    needed: "2026-10-12",
    firstUse: null,
    stored: { first: "2026-10-12", last: "2026-11-11" },
    now: "2026-11-11T17:00:00Z",
  },
  {
    name: "An answer without the expected day holds that currency for 15 minutes",
    kind: "hold",
    steps: [
      {
        kind: "answered",
        at: "2026-11-11T17:00:00Z",
        currency: "USD",
        newest: "2026-11-10",
      },
      { kind: "holds", at: "2026-11-11T17:14:00Z", currency: "USD" },
      { kind: "holds", at: "2026-11-11T17:14:00Z", currency: "GBP" },
      { kind: "holds", at: "2026-11-11T17:15:00Z", currency: "USD" },
    ],
    byHand: {
      arithmetic:
        "After 16:30 the 11th is expected and the answer stops at the 10th: USD is held until 17:15Z. GBP was never asked and is free.",
      figures: {
        "holds.0": "held",
        "holds.1": "free",
        "holds.2": "free",
      },
    },
  },
  {
    name: "An empty answer holds; an answer with the day releases the hold",
    kind: "hold",
    steps: [
      {
        kind: "answered",
        at: "2026-11-11T17:00:00Z",
        currency: "USD",
        newest: null,
      },
      { kind: "holds", at: "2026-11-11T17:01:00Z", currency: "USD" },
      {
        kind: "answered",
        at: "2026-11-11T17:02:00Z",
        currency: "USD",
        newest: "2026-11-11",
      },
      { kind: "holds", at: "2026-11-11T17:03:00Z", currency: "USD" },
    ],
  },
  {
    name: "Before 16:30 an answer ending the day before holds nothing",
    kind: "hold",
    steps: [
      {
        kind: "answered",
        at: "2026-11-11T09:00:00Z",
        currency: "USD",
        newest: "2026-11-10",
      },
      { kind: "holds", at: "2026-11-11T09:01:00Z", currency: "USD" },
    ],
    byHand: {
      arithmetic:
        "At 10:00 CET the newest day out is the 10th, which the answer holds: nothing is late.",
      figures: { "holds.0": "free" },
    },
  },
];

export function evaluate(input: FxScheduleInput) {
  switch (input.kind) {
    case "latest":
      return { day: latestEcbDay(new Date(input.now)) };
    case "fetch-from":
      return {
        from: ecbFetchFrom({
          needed: input.needed,
          firstUse: input.firstUse,
          stored: input.stored,
          now: new Date(input.now),
        }),
      };
    case "hold": {
      const hold = new EcbHold();
      const holds: ("held" | "free")[] = [];
      for (const step of input.steps) {
        if (step.kind === "answered") {
          hold.answered(step.currency, step.newest, new Date(step.at));
        } else {
          holds.push(
            hold.holds(step.currency, new Date(step.at)) ? "held" : "free",
          );
        }
      }
      return { holds };
    }
  }
}

export const FX_SCHEDULE_CONTRACT_FILE = fileURLToPath(
  new URL("./fx-schedule.json", import.meta.url),
);

export function fxScheduleContractJson(): string {
  return contractJson(
    "fx-schedule",
    "When to ask the ECB for a currency's reference rates. latest: the newest day whose rate is out at now, which is today once Frankfurt clocks (Europe/Berlin) read 16:30, else yesterday, then back over weekends and TARGET closings (1 January, Good Friday, Easter Monday, 1 May, 25 and 26 December, Easter from the Gregorian computus); 16:30 is local, so it is 15:30Z in CET and 14:30Z in CEST. fetch-from: the first day to ask for, or null to ask nothing. With nothing stored, or a first use before the first stored day, it is needed; otherwise it is the last stored day, and null when that day is already the latest. hold: after an answer, a currency whose newest day is missing (null) or older than latest at that moment is held for 15 minutes from the answer, and an answer with the latest day releases it; a holds step reads held or free at its instant. Instants are ISO in UTC, days YYYY-MM-DD. Shared with the mobile client: both implementations must reproduce every case. expect is written by running the TypeScript core; byHand.figures, where a case has it, are worked out by hand, its arithmetic says how, and each key is a dotted path into expect.",
    cases.map(({ byHand, ...input }) => ({
      ...input,
      ...(byHand ? { byHand } : {}),
      expect: evaluate(input),
    })),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(FX_SCHEDULE_CONTRACT_FILE, fxScheduleContractJson());
}
