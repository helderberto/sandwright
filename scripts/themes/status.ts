import { hexToHsl, hslToHex, hueDistance } from './color.ts';

export const STATUS_NAMES = [
  'failed',
  'done',
  'incomplete',
  'interrupted',
  'running',
  'stopped',
] as const;

export type StatusName = (typeof STATUS_NAMES)[number];

export interface Picked {
  readonly colour: string;
  readonly synthesized: boolean;
}

const TARGET_HUE: Readonly<Record<StatusName, number>> = {
  failed: 5,
  done: 140,
  incomplete: 215,
  running: 45,
  interrupted: 25,
  stopped: 320,
};

const NEAR = 22;
const MIN_SATURATION = 0.2;

const mean = (values: readonly number[], fallback: number): number =>
  values.length === 0 ? fallback : values.reduce((sum, value) => sum + value, 0) / values.length;

const nearest = ({
  pool,
  hue,
}: {
  readonly pool: readonly string[];
  readonly hue: number;
}): string | undefined =>
  pool
    .map((colour) => ({ colour, gap: hueDistance({ a: hexToHsl(colour).h, b: hue }) }))
    .filter(({ gap }) => gap <= NEAR)
    .toSorted((a, b) => a.gap - b.gap)[0]?.colour;

export interface Status extends Picked {
  readonly name: StatusName;
}

// Maps the theme's colourful colours to the dashboard's statuses by hue. A status
// with no colour near its hue gets one made at that hue, with the theme's own
// saturation and lightness.
export const pickStatuses = (candidates: readonly string[]): readonly Status[] => {
  const colourful = [...new Set(candidates)].filter(
    (colour) => hexToHsl(colour).s >= MIN_SATURATION,
  );
  const saturation = mean(
    colourful.map((colour) => hexToHsl(colour).s),
    0.6,
  );
  const lightness = mean(
    colourful.map((colour) => hexToHsl(colour).l),
    0.55,
  );
  return STATUS_NAMES.reduce<readonly Status[]>((done, name) => {
    const used = done.map((entry) => entry.colour);
    const pool = colourful.filter((colour) => !used.includes(colour));
    const found = nearest({ pool, hue: TARGET_HUE[name] });
    if (found !== undefined) {
      return [...done, { name, colour: found, synthesized: false }];
    }
    const made = (offset: number): string =>
      hslToHex({ h: (TARGET_HUE[name] + offset) % 360, s: saturation, l: lightness });
    const fresh = [0, 12, 24, 36].map(made).find((colour) => !used.includes(colour)) ?? made(48);
    return [...done, { name, colour: fresh, synthesized: true }];
  }, []);
};
