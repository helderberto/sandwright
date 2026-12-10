import type { GroveTheme } from './types.ts';

const LINE = /^(\w+)\s*=\s*"([^"]*)"/;

// grove's theme files are flat `key = "value"` lines, so no TOML library is needed.
export const parseTheme = (text: string): GroveTheme => {
  const pairs = text
    .split('\n')
    .map((line) => LINE.exec(line.trim()))
    .filter((match) => match !== null)
    .map((match) => [match[1] ?? '', match[2] ?? ''] as const);
  const fields = Object.fromEntries(pairs);
  const { source = '', variant, ...rest } = fields;
  if (variant !== 'light' && variant !== 'dark') {
    throw new Error(`theme has no light or dark variant: ${variant ?? 'missing'}`);
  }
  const colours = Object.fromEntries(
    Object.entries(rest).map(([key, value]) => [key, value.toLowerCase()]),
  );
  return { source, variant, colours };
};
