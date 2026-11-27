import Decimal from "decimal.js";

import type { TaxBracket } from "~/core/tax";

export function scalePosition(
  brackets: readonly TaxBracket[],
  base: string,
): number {
  const n = brackets.length;
  const value = new Decimal(base);
  if (n === 0 || value.lte(0)) return 0;

  for (let i = 0; i < n; i++) {
    const bracket = brackets[i];
    if (!bracket) continue;
    const from = new Decimal(bracket.from);
    if (bracket.to === null) return (i + 0.5) / n;
    const to = new Decimal(bracket.to);
    if (value.lte(to)) {
      const within = to.eq(from) ? 1 : value.minus(from).div(to.minus(from));
      return (i + Decimal.max(within, 0).toNumber()) / n;
    }
  }
  return 1;
}
