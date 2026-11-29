import { Icon } from "./icons";
import {
  instrumentMark,
  type MarkSubject,
  type TileGlyph,
} from "./instrument-mark";

const GLYPH: Record<TileGlyph, (typeof Icon)[keyof typeof Icon]> = {
  equityFund: Icon.equityFund,
  bondFund: Icon.bondFund,
  commodityFund: Icon.commodityFund,
  crypto: Icon.crypto,
  fund: Icon.fund,
};

const SIZE = {
  md: { box: "size-9", glyph: 20, initial: "text-[14px]" },
  lg: { box: "size-12", glyph: 24, initial: "text-[18px]" },
} as const;

export function InstrumentMark({
  instrument,
  size = "md",
}: {
  instrument: MarkSubject;
  size?: keyof typeof SIZE;
}) {
  const mark = instrumentMark(instrument);
  const { box, glyph, initial } = SIZE[size];
  const shell = `inline-flex ${box} shrink-0 items-center justify-center border border-border bg-surface-2 text-body`;

  if (mark.shape === "circle") {
    return (
      <span
        aria-hidden
        className={`${shell} rounded-full font-medium text-text ${initial}`}
      >
        {mark.initial}
      </span>
    );
  }

  const Glyph = mark.shape === "coin" ? Icon.crypto : GLYPH[mark.glyph];
  return (
    <span
      aria-hidden
      className={`${shell} ${mark.shape === "coin" ? "rounded-full" : "rounded-tile"}`}
    >
      <Glyph size={glyph} />
    </span>
  );
}
