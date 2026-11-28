const CURRENCIES =
  "USD|EUR|CHF|GBP|GBX|JPY|HKD|CAD|AUD|SEK|NOK|DKK|CNY|TWD|KRW|INR|SGD|BRL|ZAR|MXN|ILS|NZD|PLN";

const TAILS = [
  new RegExp(String.raw`\s+(?:COM\s+)?(?:${CURRENCIES})\s?\d*\.?\d+$`),
  /\s+(?:NPV|REG|REGD|ORD|SHS|COM|(?:CL|CLASS|SER|SERIES)\s+[A-Z])$/,
];

const KEPT_UPPER = new Set(["ASML", "NVIDIA", "BASF", "LVMH", "HSBC", "RELX"]);

const SHORT_TITLED = new Map([
  ["INC", "Inc"],
  ["CO", "Co"],
  ["LTD", "Ltd"],
]);

function stripTails(name: string): string {
  let current = name.trim();
  for (;;) {
    const next = TAILS.reduce((text, tail) => text.replace(tail, ""), current);
    if (next === current || next === "") return current;
    current = next;
  }
}

function titleWord(word: string): string {
  const titled = SHORT_TITLED.get(word);
  if (titled) return titled;
  if (!/^[A-Z']+$/.test(word) || word.length <= 3 || KEPT_UPPER.has(word)) {
    return word;
  }
  if (word.startsWith("MC") && word.length > 4) {
    return `Mc${word.charAt(2)}${word.slice(3).toLowerCase()}`;
  }
  return word.charAt(0) + word.slice(1).toLowerCase();
}

export function cleanHoldingName(name: string): string {
  const stripped = stripTails(name);
  if (/[a-z]/.test(stripped)) return stripped;
  return stripped
    .split(" ")
    .map((word) => word.split("-").map(titleWord).join("-"))
    .join(" ");
}
