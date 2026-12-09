export interface Fill {
  color: string;
  hatched: boolean;
}

const RAMP = [
  { color: "var(--color-dn-1)", hatched: false },
  { color: "var(--color-dn-2)", hatched: false },
  { color: "var(--color-dn-3)", hatched: false },
  { color: "var(--color-dn-4)", hatched: true },
  { color: "var(--color-dn-2)", hatched: true },
  { color: "var(--color-dn-3)", hatched: true },
] as const satisfies readonly Fill[];

export function categoryFill(index: number): Fill {
  return RAMP[index % RAMP.length] ?? RAMP[0];
}
