type Counts = ReadonlyMap<string, ReadonlyMap<string, number>>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const countOf = (entry: unknown) => {
  if (!isRecord(entry) || Object.keys(entry).join() !== 'count') {
    return null;
  }
  const { count } = entry;
  return typeof count === 'number' && Number.isSafeInteger(count) && count > 0 ? count : null;
};

const rulesOf = (rules: unknown) => {
  const counted = isRecord(rules)
    ? Object.entries(rules).map(([rule, entry]) => [rule, countOf(entry)] as const)
    : [];
  return isRecord(rules) && counted.every(([, count]) => count !== null)
    ? new Map(counted.map(([rule, count]) => [rule, count ?? 0]))
    : null;
};

// Only the exact shape ESLint writes: file, rule, `{ count }`. Anything else reads as null.
const parse = (text: string): Counts | null => {
  const parsed = ((): unknown => {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  })();
  if (!isRecord(parsed)) {
    return null;
  }
  const files = Object.entries(parsed).map(([file, rules]) => [file, rulesOf(rules)] as const);
  return files.every(([, rules]) => rules !== null)
    ? new Map(files.map(([file, rules]) => [file, rules ?? new Map<string, number>()]))
    : null;
};

// True only when `after` is a strict subset of `before`: entries removed or counts lowered,
// nothing added or raised. Both must parse as a suppressions file, or it stays guarded.
export const tightensSuppressions = ({ before, after }: { before: string; after: string }) => {
  const old = parse(before);
  const next = parse(after);
  if (old === null || next === null) {
    return false;
  }
  return [...next].every(
    ([file, rules]) =>
      old.has(file) &&
      [...rules].every(([rule, count]) => count <= (old.get(file)?.get(rule) ?? 0)),
  );
};
