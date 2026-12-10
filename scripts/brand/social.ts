import { COLOURS, SUBLINE, TAGLINE } from './constants.ts';
import type { Mode } from './constants.ts';
import { draftingFrame } from './drafting.ts';
import { markSvg, tileSvg } from './mark.ts';

export type Layout = 'wide' | 'card' | 'portrait';

export interface Canvas {
  readonly width: number;
  readonly height: number;
  readonly layout: Layout;
}

interface Scene {
  readonly mode: Mode;
  readonly unit: number;
}

const px = (unit: number, factor: number): string => `${(unit * factor).toFixed(2)}px`;

const wide = ({ mode, unit }: Scene): string =>
  `<div class="row" style="gap:${px(unit, 0.9)}">${markSvg({ mode, size: 5.4 * unit })}` +
  `<div><div class="word" style="font-size:${px(unit, 4.2)}">sandwright</div>` +
  `<div class="tag" style="font-size:${px(unit, 1.05)};margin-top:${px(unit, 0.5)}">${TAGLINE.join(' ')}</div></div></div>`;

const card = ({ mode, unit }: Scene): string =>
  `<div class="row" style="justify-content:space-between;padding:0 ${px(unit, 1.4)}">` +
  `<div><div class="word" style="font-size:${px(unit, 0.95)}">sandwright</div>` +
  `<h1 style="font-size:${px(unit, 1.3)};margin:${px(unit, 0.6)} 0 ${px(unit, 0.5)}">${TAGLINE.join('<br>')}</h1>` +
  `<div class="sub" style="font-size:${px(unit, 0.42)}">${SUBLINE}</div></div>` +
  `${markSvg({ mode, size: 4.6 * unit })}</div>`;

const portrait = ({ mode, unit }: Scene): string =>
  `<div class="col" style="gap:${px(unit, 0.5)}">${tileSvg({ mode, size: 4.2 * unit, corner: 23 })}` +
  `<div class="word" style="font-size:${px(unit, 1.6)};margin-top:${px(unit, 0.3)}">sandwright</div>` +
  `<h1 style="font-size:${px(unit, 1.15)};margin:${px(unit, 0.9)} 0 ${px(unit, 0.3)};text-align:center">${TAGLINE.join('<br>')}</h1>` +
  `<div class="sub" style="font-size:${px(unit, 0.4)};text-align:center;max-width:${px(unit, 7)}">${SUBLINE}</div></div>`;

const SCENES = { wide, card, portrait } as const;

const unitOf = ({ width, height, layout }: Canvas): number =>
  layout === 'portrait' ? width / 10 : height / 10;

export const socialBody = ({ canvas, mode }: { canvas: Canvas; mode: Mode }): string => {
  const colours = COLOURS[mode];
  return (
    `<style>` +
    `body{width:${canvas.width}px;height:${canvas.height}px;color:${colours.ink};` +
    `background:radial-gradient(60% 90% at 72% 40%,${colours.glow},transparent 70%),${colours.ground};` +
    `display:flex;align-items:center;justify-content:center;position:relative;font-family:'Geist',sans-serif}` +
    `.row{display:flex;align-items:center;width:100%;justify-content:center}` +
    `.col{display:flex;flex-direction:column;align-items:center}` +
    `.word,h1{font-family:'Bricolage Grotesque',sans-serif;font-weight:700;letter-spacing:-0.04em;line-height:1}` +
    `h1{line-height:1.05}` +
    `.tag,.sub{color:${colours.muted};font-weight:500}` +
    `</style>${SCENES[canvas.layout]({ mode, unit: unitOf(canvas) })}` +
    draftingFrame({ mode, unit: unitOf(canvas), label: `${canvas.width} x ${canvas.height}` })
  );
};
