import { TOKENS } from './tokens.ts';
import { convertTheme } from './convert.ts';
import { BUILT_IN, NAMES, PAIRS } from './pairs.ts';
import type { Adjustment, GroveTheme, Mode } from './types.ts';

export interface Entry {
  readonly id: string;
  readonly name: string;
  readonly sources: readonly string[];
  readonly light?: readonly string[];
  readonly dark?: readonly string[];
  readonly adjustments: readonly (Adjustment & { readonly mode: Mode })[];
}

const titleCase = (stem: string): string =>
  stem.replace(
    /(^|-)(\w)/g,
    (_match, dash: string, letter: string) => `${dash && ' '}${letter.toUpperCase()}`,
  );

const half = ({ theme, mode }: { readonly theme: GroveTheme; readonly mode: Mode }) => {
  const { tokens, adjustments } = convertTheme(theme);
  return {
    values: TOKENS.map((token) => tokens[token] ?? ''),
    adjustments: adjustments.map((adjustment) => ({ ...adjustment, mode })),
  };
};

const entryOf = ({
  id,
  name,
  halves,
}: {
  readonly id: string;
  readonly name: string;
  readonly halves: readonly { readonly theme: GroveTheme; readonly mode: Mode }[];
}): Entry => {
  const built = halves.map(({ theme, mode }) => ({ mode, theme, ...half({ theme, mode }) }));
  const values = (mode: Mode) => built.find((entry) => entry.mode === mode)?.values;
  return {
    id,
    name,
    sources: built.map((entry) => entry.theme.source),
    ...(values('light') === undefined ? {} : { light: values('light') }),
    ...(values('dark') === undefined ? {} : { dark: values('dark') }),
    adjustments: built.flatMap((entry) => entry.adjustments),
  };
};

// One entry per dashboard palette that grove has and the dashboard does not yet ship by hand.
export const buildEntries = (themes: Readonly<Record<string, GroveTheme>>): readonly Entry[] => {
  const paired = PAIRS.flatMap((pair) => {
    const [light, dark] = [themes[pair.light], themes[pair.dark]];
    return light === undefined || dark === undefined
      ? []
      : [
          entryOf({
            id: pair.id,
            name: pair.name,
            halves: [
              { theme: light, mode: 'light' },
              { theme: dark, mode: 'dark' },
            ],
          }),
        ];
  });
  const taken: readonly string[] = [
    ...BUILT_IN,
    ...PAIRS.flatMap((pair) => [pair.light, pair.dark]),
  ];
  const singles = Object.entries(themes)
    .filter(([stem]) => !taken.includes(stem))
    .map(([stem, theme]) =>
      entryOf({
        id: stem,
        name: NAMES[stem] ?? titleCase(stem),
        halves: [{ theme, mode: theme.variant }],
      }),
    );
  return [...paired, ...singles].toSorted((a, b) => a.name.localeCompare(b.name));
};
