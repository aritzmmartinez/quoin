import {
  effectiveExposure,
  type Instrument,
  type InstrumentType,
} from "~/core/domain";

export type TileGlyph =
  | "equityFund"
  | "bondFund"
  | "commodityFund"
  | "crypto"
  | "fund";

export type Mark =
  | { shape: "circle"; initial: string }
  | { shape: "coin" }
  | { shape: "tile"; glyph: TileGlyph };

export type MarkSubject = Pick<Instrument, "type" | "exposureKind" | "name">;

export function instrumentMark(subject: MarkSubject): Mark {
  const type: InstrumentType = subject.type;
  if (type === "STOCK")
    return { shape: "circle", initial: initialOf(subject.name) };
  if (type === "CRYPTO") return { shape: "coin" };

  switch (effectiveExposure(subject).kind) {
    case "EQUITY_FUND":
      return { shape: "tile", glyph: "equityFund" };
    case "BOND_FUND":
      return { shape: "tile", glyph: "bondFund" };
    case "COMMODITY":
      return { shape: "tile", glyph: "commodityFund" };
    case "CRYPTO":
      return { shape: "tile", glyph: "crypto" };
    case "COMPANY":
    case null:
      return { shape: "tile", glyph: "fund" };
  }
}

function initialOf(name: string): string {
  const first = Array.from(name.trim())[0];
  return first === undefined ? "?" : first.toUpperCase();
}
