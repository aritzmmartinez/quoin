import Decimal from "decimal.js";

import type { TaxBracket } from "~/core/tax";

export interface ScaleSegment {
  from: string;
  to: string | null;
  rate: string;
  width: number;
  fill: number;
  broken: boolean;
}

export function scaleLayout(
  brackets: readonly TaxBracket[],
  base: string,
): ScaleSegment[] {
  const widths = brackets.map((b) =>
    b.to === null ? null : new Decimal(b.to).minus(b.from),
  );
  const closed = widths
    .filter((w): w is Decimal => w !== null && w.gt(0))
    .sort((a, b) => a.comparedTo(b));
  const middle = closed.length / 2;
  const median =
    closed.length === 0
      ? new Decimal(1)
      : closed.length % 2 === 1
        ? (closed[Math.floor(middle)] ?? new Decimal(1))
        : (closed[middle - 1] ?? new Decimal(0))
            .plus(closed[middle] ?? new Decimal(0))
            .div(2);
  const cap = median.times(2);
  const value = new Decimal(base);

  const drawn = brackets.map((bracket, i) => {
    const euros = widths[i] ?? null;
    const shown = euros === null ? cap : Decimal.min(euros, cap);
    const span = euros === null ? cap : euros;
    const into = value.minus(bracket.from);
    const fill = into.lte(0)
      ? 0
      : span.isZero()
        ? 1
        : Decimal.min(into.div(span), 1).toNumber();
    return {
      from: bracket.from,
      to: bracket.to,
      rate: bracket.rate,
      shown,
      fill,
      broken: euros === null || euros.gt(cap),
    };
  });

  const total = drawn.reduce((sum, s) => sum.plus(s.shown), new Decimal(0));
  return drawn.map(({ shown, ...segment }) => ({
    ...segment,
    width: total.isZero() ? 0 : shown.div(total).toNumber(),
  }));
}
