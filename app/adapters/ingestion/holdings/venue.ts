/**
 * Normalise however an issuer spells a venue into an ISO country code.
 *
 * Vanguard writes "US", iShares writes "United States", and a Spanish issuer
 * could write "Estados Unidos" — the same listing, three strings. Left alone
 * they became three leaves, so the parser was manufacturing collisions of its
 * own on top of the real ones.
 *
 * `Intl.DisplayNames` does this without a table to maintain: it already knows
 * every country in every locale the runtime ships, so the reverse index comes
 * from the standard library rather than from a list that rots.
 */

import { fromExchangeCode } from "~/adapters/identity/openfigi/venues";

const LOCALES = ["en", "es", "de", "fr", "it", "nl", "pt"] as const;

const ISO2 = /^[A-Z]{2}$/;

interface Regions {
  byName: Map<string, string>;
  named: Set<string>;
}

let regions: Regions | null = null;

function buildRegions(): Regions {
  const byName = new Map<string, string>();
  const named = new Set<string>();

  for (const locale of LOCALES) {
    let names: Intl.DisplayNames;
    try {
      names = new Intl.DisplayNames([locale], { type: "region" });
    } catch {
      continue;
    }

    for (let first = 65; first <= 90; first++) {
      for (let second = 65; second <= 90; second++) {
        const code = String.fromCharCode(first, second);
        let name: string | undefined;
        try {
          name = names.of(code);
        } catch {
          continue;
        }
        // An unassigned code returns itself rather than throwing.
        if (!name || name === code) continue;
        named.add(code);
        byName.set(fold(name), canonicalRegion(code));
      }
    }
  }

  return { byName, named };
}

export function canonicalRegion(code: string): string {
  try {
    const [tag] = Intl.getCanonicalLocales(`und-${code}`);
    return (tag && new Intl.Locale(tag).region) ?? code;
  } catch {
    return code;
  }
}

function canonicalCode(code: string): string {
  regions ??= buildRegions();
  return regions.named.has(code) ? canonicalRegion(code) : code;
}

// Named by the runtime but not countries of ISO 3166-1: exceptionally
// reserved codes and the user-assigned ranges.
const NOT_ISO = new Set([
  "AC",
  "CP",
  "CQ",
  "DG",
  "EA",
  "EU",
  "EZ",
  "IC",
  "TA",
  "UN",
]);
const USER_ASSIGNED = /^(AA|Q[M-Z]|X[A-Z]|ZZ)$/;

export function isIso3166(code: string): boolean {
  regions ??= buildRegions();
  return (
    ISO2.test(code) &&
    regions.named.has(code) &&
    canonicalRegion(code) === code &&
    !NOT_ISO.has(code) &&
    !USER_ASSIGNED.test(code)
  );
}

export function isObsoleteRegion(code: string): boolean {
  return ISO2.test(code) && canonicalCode(code) !== code;
}

/** Case, accents and punctuation vary; the country does not. */
function fold(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,'’`()]/g, "")
    .replace(/\s+/g, " ");
}

/**
 * The ISO code for a venue, or null when the string is not a country — an
 * exchange name like "NASDAQ" is left for the caller to keep verbatim, since
 * guessing at it would merge venues that are genuinely different.
 */
export function toCountryCode(raw: string): string | null {
  const text = raw.trim();
  if (text === "") return null;
  if (ISO2.test(text)) return canonicalCode(text);

  regions ??= buildRegions();
  return regions.byName.get(fold(text)) ?? null;
}

/** Normalised when we can, verbatim when we cannot. Never empty. */
export function normaliseVenue(raw: string): string {
  return toCountryCode(raw) ?? raw.trim();
}

/** Marks a two-letter code kept as written: it is read as no country. */
export const LITERAL_VENUE = "~";

/** An identity as a person reads it: a literal venue without its mark. */
export function shownIdentity(identity: string): string {
  return identity.replace(`.${LITERAL_VENUE}`, ".");
}

const MARKET_HEADER = /exchange|bolsa|venue|plaza/i;
const PLACE_HEADER = /region|country|pa[ií]s|location/i;

/**
 * How one qualifier column is read. A column named for a place goes through
 * `normaliseVenue`. A column named for a market may carry Bloomberg exchange
 * codes, which share the two-letter space with ISO (`CH` is China there,
 * Switzerland here): it is Bloomberg's when it holds a code of the table that is
 * no ISO country (`LN`, `FP`), and then each code of the table becomes its
 * country. Any other two-letter code in it is kept literal, so it never merges
 * with a country's key and yields no currency. Full names read as before.
 */
export function venueReader(
  column: string,
  values: readonly string[],
): (raw: string) => string {
  if (!MARKET_HEADER.test(column) || PLACE_HEADER.test(column)) {
    return normaliseVenue;
  }
  const bloomberg = values.some((value) => {
    const code = value.trim();
    return (
      ISO2.test(code) && fromExchangeCode(code) !== null && !isIso3166(code)
    );
  });
  return (raw) => {
    const code = raw.trim();
    if (!ISO2.test(code)) return normaliseVenue(raw);
    const country = bloomberg ? fromExchangeCode(code) : null;
    return country ?? `${LITERAL_VENUE}${code}`;
  };
}

/** Share of a column's values that name a country, used to rank qualifiers. */
export function countryShare(values: readonly string[]): number {
  const filled = values.filter((v) => v.trim() !== "");
  if (filled.length === 0) return 0;
  return filled.filter((v) => toCountryCode(v) !== null).length / filled.length;
}
