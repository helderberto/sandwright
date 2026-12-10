import { COLOURS } from './constants.ts';
import type { Colours, Mode } from './constants.ts';

const WALL = 'M60 18 H32 Q18 18 18 32 V68 Q18 82 32 82 H68 Q82 82 82 68 V42';

export interface MarkOptions {
  readonly colours: Colours;
  readonly small?: boolean;
}

// The wall: a square outline with one opening, and the agent as a dot inside.
export const markShapes = ({ colours, small = false }: MarkOptions): string => {
  const stroke = small ? 11 : 9;
  const radius = small ? 12 : 10;
  return (
    `<path d="${WALL}" fill="none" stroke="${colours.ink}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="50" cy="50" r="${radius}" fill="${colours.accent}"/>`
  );
};

export const markSvg = ({ mode, size }: { mode: Mode; size: number }): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="sandwright">${markShapes({ colours: COLOURS[mode] })}</svg>`;

export interface TileOptions {
  readonly mode: Mode;
  readonly size: number;
  readonly corner: number;
  readonly small?: boolean;
}

// The filled app icon: the mark on its ground, with a soft top highlight on dark and a hairline on light.
// Small tiles get a heavier, larger mark so 16px stays legible.
export const tileSvg = ({ mode, size, corner, small = false }: TileOptions): string => {
  const colours = COLOURS[mode];
  const scale = small ? 0.9 : 0.8;
  const offset = (100 - 100 * scale) / 2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="sandwright">` +
    `<defs><linearGradient id="lift" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.12"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>` +
    `<rect width="100" height="100" rx="${corner}" fill="${colours.ground}"/>` +
    (mode === 'dark'
      ? `<rect width="100" height="100" rx="${corner}" fill="url(#lift)"/>`
      : corner > 0
        ? `<rect x="0.5" y="0.5" width="99" height="99" rx="${corner - 0.5}" fill="none" stroke="${colours.line}" stroke-width="1"/>`
        : '') +
    `<g transform="translate(${offset} ${offset}) scale(${scale})">${markShapes({ colours, small })}</g></svg>`
  );
};

// One favicon that follows the viewer's colour scheme.
export const adaptiveFaviconSvg = (): string => {
  const { light, dark } = COLOURS;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 100 100" role="img" aria-label="sandwright">` +
    `<style>.g{fill:${light.ground}}.w{stroke:${light.ink}}.a{fill:${light.accent}}` +
    `@media (prefers-color-scheme:dark){.g{fill:${dark.ground}}.w{stroke:${dark.ink}}.a{fill:${dark.accent}}}</style>` +
    `<rect class="g" width="100" height="100" rx="22"/>` +
    `<g transform="translate(5 5) scale(0.9)">` +
    `<path class="w" d="${WALL}" fill="none" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle class="a" cx="50" cy="50" r="12"/></g></svg>`
  );
};
