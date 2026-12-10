import { contrastRatio } from './contrast.ts';
import type { Hsl } from './types.ts';

const channels = (hex: string): readonly number[] =>
  [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));

const toHex = (values: readonly number[]): string =>
  `#${values.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;

export const hexToHsl = (hex: string): Hsl => {
  const [r = 0, g = 0, b = 0] = channels(hex).map((value) => value / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  if (delta === 0) {
    return { h: 0, s: 0, l };
  }
  const s = delta / (1 - Math.abs(2 * l - 1));
  const sector =
    max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return { h: (sector * 60 + 360) % 360, s, l };
};

export const hslToHex = ({ h, s, l }: Hsl): string => {
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const at = (n: number): number => {
    const k = (n + h / 30) % 12;
    return (l - (chroma / 2) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  };
  return toHex([at(0), at(8), at(4)]);
};

export const hueDistance = ({ a, b }: { readonly a: number; readonly b: number }): number => {
  const gap = Math.abs(a - b) % 360;
  return Math.min(gap, 360 - gap);
};

export const mix = ({
  from,
  to,
  share,
}: {
  readonly from: string;
  readonly to: string;
  readonly share: number;
}): string => {
  const end = channels(to);
  return toHex(channels(from).map((value, index) => value + ((end[index] ?? 0) - value) * share));
};

const STEP = 0.01;

interface Goal {
  readonly against: readonly string[];
  readonly min: number;
}

const passes = ({ colour, goal }: { readonly colour: string; readonly goal: Goal }): boolean =>
  goal.against.every((ground) => contrastRatio(colour, ground) >= goal.min);

const walk = ({
  hsl,
  direction,
  goal,
}: {
  readonly hsl: Hsl;
  readonly direction: number;
  readonly goal: Goal;
}): string | null => {
  const colour = hslToHex(hsl);
  if (passes({ colour, goal })) {
    return colour;
  }
  const l = hsl.l + direction * STEP;
  return l < 0 || l > 1 ? null : walk({ hsl: { ...hsl, l }, direction, goal });
};

// Moves lightness away from the grounds in 1% steps, keeping hue and saturation.
export const nudge = ({
  colour,
  against,
  min,
}: {
  readonly colour: string;
  readonly against: readonly string[];
  readonly min: number;
}): string => {
  const goal = { against, min };
  if (passes({ colour, goal })) {
    return colour;
  }
  const darkGrounds = against.every((ground) => hexToHsl(ground).l < 0.5);
  const walked = walk({ hsl: hexToHsl(colour), direction: darkGrounds ? 1 : -1, goal });
  return walked ?? (darkGrounds ? '#ffffff' : '#000000');
};
