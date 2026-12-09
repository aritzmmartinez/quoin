import { describe, expect, it } from "vitest";

import { EcbHold, ecbFetchFrom, latestEcbDay } from "./ecb-schedule";

const utc = (value: string) => new Date(value);

describe("latestEcbDay", () => {
  it("counts a TARGET day from 16:30 on Frankfurt clocks, winter and summer", () => {
    expect(latestEcbDay(utc("2026-11-11T15:29:00Z"))).toBe("2026-11-10");
    expect(latestEcbDay(utc("2026-11-11T15:30:00Z"))).toBe("2026-11-11");
    expect(latestEcbDay(utc("2026-07-15T14:29:00Z"))).toBe("2026-07-14");
    expect(latestEcbDay(utc("2026-07-15T14:30:00Z"))).toBe("2026-07-15");
  });

  it("keeps 16:30 local across the clock changes", () => {
    expect(latestEcbDay(utc("2026-03-30T14:29:00Z"))).toBe("2026-03-27");
    expect(latestEcbDay(utc("2026-03-30T14:30:00Z"))).toBe("2026-03-30");
    expect(latestEcbDay(utc("2026-10-26T15:29:00Z"))).toBe("2026-10-23");
    expect(latestEcbDay(utc("2026-10-26T15:30:00Z"))).toBe("2026-10-26");
  });

  it("falls back over weekends and TARGET closings to the last business day", () => {
    expect(latestEcbDay(utc("2026-11-14T12:00:00Z"))).toBe("2026-11-13");
    expect(latestEcbDay(utc("2026-11-16T09:00:00Z"))).toBe("2026-11-13");
    expect(latestEcbDay(utc("2026-04-03T18:00:00Z"))).toBe("2026-04-02");
    expect(latestEcbDay(utc("2026-04-06T18:00:00Z"))).toBe("2026-04-02");
    expect(latestEcbDay(utc("2026-04-07T09:00:00Z"))).toBe("2026-04-02");
    expect(latestEcbDay(utc("2026-12-28T09:00:00Z"))).toBe("2026-12-24");
    expect(latestEcbDay(utc("2027-01-01T18:00:00Z"))).toBe("2026-12-31");
  });
});

describe("ecbFetchFrom", () => {
  const afterPublication = utc("2026-11-11T17:00:00Z");

  it("asks a series never stored from what is needed", () => {
    expect(
      ecbFetchFrom({
        needed: "2026-01-01",
        firstUse: "2026-01-08",
        stored: { first: null, last: null },
        now: afterPublication,
      }),
    ).toBe("2026-01-01");
  });

  it("asks nothing of a series that holds the newest day published", () => {
    expect(
      ecbFetchFrom({
        needed: "2026-01-01",
        firstUse: "2026-01-08",
        stored: { first: "2025-12-01", last: "2026-11-11" },
        now: afterPublication,
      }),
    ).toBeNull();
    expect(
      ecbFetchFrom({
        needed: "2026-01-01",
        firstUse: "2026-01-08",
        stored: { first: "2025-12-01", last: "2026-11-10" },
        now: utc("2026-11-11T09:00:00Z"),
      }),
    ).toBeNull();
  });

  it("asks a series behind the schedule from its last day", () => {
    expect(
      ecbFetchFrom({
        needed: "2026-01-01",
        firstUse: "2026-01-08",
        stored: { first: "2025-12-01", last: "2026-11-10" },
        now: afterPublication,
      }),
    ).toBe("2026-11-10");
  });

  it("goes back for a first use before the stored series, even when it is up to date", () => {
    expect(
      ecbFetchFrom({
        needed: "2025-10-01",
        firstUse: "2025-10-08",
        stored: { first: "2025-12-01", last: "2026-11-11" },
        now: afterPublication,
      }),
    ).toBe("2025-10-01");
  });
});

describe("EcbHold", () => {
  const now = utc("2026-11-11T17:00:00Z");
  const later = (minutes: number) => new Date(now.getTime() + minutes * 60_000);

  it("holds a currency 15 minutes after an answer without the expected day", () => {
    const hold = new EcbHold();
    hold.answered("USD", "2026-11-10", now);
    expect(hold.holds("USD", later(14))).toBe(true);
    expect(hold.holds("USD", later(15))).toBe(false);
    expect(hold.holds("GBP", now)).toBe(false);
  });

  it("holds after an empty answer and releases on one with the day", () => {
    const hold = new EcbHold();
    hold.answered("USD", null, now);
    expect(hold.holds("USD", now)).toBe(true);
    hold.answered("USD", "2026-11-11", now);
    expect(hold.holds("USD", now)).toBe(false);
  });
});
