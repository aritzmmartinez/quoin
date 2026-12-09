type Field = string | null | undefined;

export function normalizeSearch(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

export function matchesSearch(
  query: string,
  fields: readonly Field[],
): boolean {
  const words = normalizeSearch(query)
    .split(/\s+/)
    .filter((w) => w !== "");
  if (words.length === 0) return true;
  const haystack = fields
    .filter((field): field is string => typeof field === "string")
    .map(normalizeSearch);
  return words.every((word) => haystack.some((field) => field.includes(word)));
}

export function filterBySearch<T>(
  items: readonly T[],
  query: string,
  fields: (item: T) => readonly Field[],
): T[] {
  return items.filter((item) => matchesSearch(query, fields(item)));
}
