import {
  atLocalTime,
  dayOf,
  parseIsoDate,
  rateDayFor,
  shiftDay,
} from "../calendar";

export const ECB_ZONE = "Europe/Berlin";
export const ECB_PUBLISHED_HOUR = 16;
export const ECB_PUBLISHED_MINUTE = 30;
export const ECB_HOLD_MS = 15 * 60_000;

export interface StoredSeries {
  first: string | null;
  last: string | null;
}

export function syncStart(
  needed: string,
  firstUse: string | null,
  stored: StoredSeries,
): string {
  if (stored.first === null || stored.last === null) return needed;
  if (firstUse !== null && firstUse < stored.first) return needed;
  return stored.last;
}

export function latestEcbDay(now: Date): string {
  const day = dayOf(now, ECB_ZONE);
  const published = atLocalTime(
    parseIsoDate(day),
    ECB_PUBLISHED_HOUR,
    ECB_PUBLISHED_MINUTE,
    ECB_ZONE,
  );
  return rateDayFor(
    now.getTime() < published.getTime() ? shiftDay(day, -1) : day,
  );
}

export function ecbFetchFrom(input: {
  needed: string;
  firstUse: string | null;
  stored: StoredSeries;
  now: Date;
}): string | null {
  const from = syncStart(input.needed, input.firstUse, input.stored);
  const { last } = input.stored;
  if (last !== null && from === last && last >= latestEcbDay(input.now)) {
    return null;
  }
  return from;
}

export class EcbHold {
  private readonly until = new Map<string, number>();

  constructor(private readonly pauseMs: number = ECB_HOLD_MS) {}

  holds(currency: string, now: Date): boolean {
    const until = this.until.get(currency);
    return until !== undefined && until > now.getTime();
  }

  answered(currency: string, newest: string | null, now: Date): void {
    if (newest === null || newest < latestEcbDay(now)) {
      this.until.set(currency, now.getTime() + this.pauseMs);
    } else {
      this.until.delete(currency);
    }
  }
}
