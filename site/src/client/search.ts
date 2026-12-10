export interface SearchEntry {
  readonly title: string;
  readonly hint: string;
  readonly url: string;
  readonly group: string;
}

const score = (entry: SearchEntry, words: readonly string[]): number => {
  const title = entry.title.toLowerCase();
  const hint = entry.hint.toLowerCase();
  const total = words.reduce((sum, word) => {
    if (title.startsWith(word)) {
      return sum + 3;
    }
    if (title.includes(word)) {
      return sum + 2;
    }
    return hint.includes(word) ? sum + 1 : sum;
  }, 0);
  return words.every((word) => title.includes(word) || hint.includes(word)) ? total : 0;
};

const LIMIT = 12;

export const searchEntries = (
  entries: readonly SearchEntry[],
  query: string,
): readonly SearchEntry[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return entries.slice(0, LIMIT);
  }
  return entries
    .map((entry) => ({ entry, rank: score(entry, words) }))
    .filter(({ rank }) => rank > 0)
    .toSorted((a, b) => b.rank - a.rank)
    .slice(0, LIMIT)
    .map(({ entry }) => entry);
};
