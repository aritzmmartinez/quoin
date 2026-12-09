import Decimal from "decimal.js";

import { parseIsoDate } from "~/core/calendar";

export interface SignedHolding {
  identity: string;
  identityKind: string;
  name: string;
  weight: string;
}

export function holdingsSignature(holdings: readonly SignedHolding[]): string {
  const text = holdings
    .map((h) =>
      [
        h.identity,
        h.identityKind,
        h.name,
        new Decimal(h.weight).toFixed(),
      ].join("\t"),
    )
    .sort()
    .join("\n");
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hash = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return `${holdings.length}:${hash.toString(36)}`;
}

export type HoldingsDay =
  | { ok: true; asOf: string; asOfInferred: boolean }
  | { ok: false; reason: "invalid-day" | "future-day" };

export function holdingsDay({
  detected,
  chosen,
  today,
}: {
  detected: string | null;
  chosen: string | null;
  today: string;
}): HoldingsDay {
  if (chosen !== null) {
    try {
      parseIsoDate(chosen);
    } catch {
      return { ok: false, reason: "invalid-day" };
    }
    if (chosen > today) return { ok: false, reason: "future-day" };
    return { ok: true, asOf: chosen, asOfInferred: false };
  }
  return detected !== null
    ? { ok: true, asOf: detected, asOfInferred: false }
    : { ok: true, asOf: today, asOfInferred: true };
}
