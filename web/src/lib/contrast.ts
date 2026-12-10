const channel = (hex: string, offset: number): number => {
  const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return value <= 0.039_28 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

// WCAG 2.x relative luminance of a #rrggbb colour.
const luminance = (hex: string): number =>
  0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);

export const contrastRatio = (foreground: string, background: string): number => {
  const [lighter, darker] = [luminance(foreground), luminance(background)].toSorted(
    (a, b) => b - a,
  );
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
};

const toByte = (hex: string, offset: number): number =>
  Number.parseInt(hex.slice(offset, offset + 2), 16);

// A #rrggbb colour laid over another at the given opacity, as a badge tint is.
export const overlay = ({
  colour,
  base,
  opacity,
}: {
  readonly colour: string;
  readonly base: string;
  readonly opacity: number;
}): string =>
  `#${[1, 3, 5]
    .map((offset) =>
      Math.round(toByte(colour, offset) * opacity + toByte(base, offset) * (1 - opacity))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
