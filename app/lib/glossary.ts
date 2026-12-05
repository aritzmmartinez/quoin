export const GLOSSARY_TOPICS = [
  "returns",
  "costs",
  "portfolio",
  "tax",
] as const;
export type GlossaryTopic = (typeof GLOSSARY_TOPICS)[number];

export const GLOSSARY_PLACES = {
  summary: "/",
  portfolio: "/portfolio",
  realized: "/realized",
  tax: "/realized?view=tax",
  allocation: "/allocation",
  rebalance: "/allocation?view=rebalance",
  currency: "/allocation?view=currency",
  overlap: "/allocation?view=overlap",
  target: "/target",
  instruments: "/instruments",
  instrument: null,
  opportunityCost: "/opportunity-cost",
  ter: "/ter-cost",
  settings: "/settings",
} as const satisfies Record<string, string | null>;
export type GlossaryPlace = keyof typeof GLOSSARY_PLACES;

export interface GlossaryEntry {
  term: string;
  short: string;
  detail: string;
  topic: GlossaryTopic;
  where: readonly GlossaryPlace[];
}
