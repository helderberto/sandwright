import { COLOURS } from './constants.ts';
import type { Mode } from './constants.ts';

export interface DraftingOptions {
  readonly mode: Mode;
  readonly unit: number;
  readonly label: string;
}

const CORNERS = [
  'top:0;left:0;border-width:1px 0 0 1px',
  'top:0;right:0;border-width:1px 1px 0 0',
  'bottom:0;left:0;border-width:0 0 1px 1px',
  'bottom:0;right:0;border-width:0 1px 1px 0',
] as const;

// The wright's marks: corner brackets, a ruler along the top edge and a dimension tag.
export const draftingFrame = ({ mode, unit, label }: DraftingOptions): string => {
  const { iron, muted } = COLOURS[mode];
  const inset = unit * 0.45;
  const arm = unit * 0.55;
  const tick = unit * 0.2;
  return (
    `<style>.frame{position:absolute;inset:${inset}px;pointer-events:none}` +
    `.bracket{position:absolute;width:${arm}px;height:${arm}px;border:0 solid ${iron};opacity:.7}` +
    `.ruler{position:absolute;top:0;left:${arm * 1.6}px;right:${arm * 1.6}px;height:${tick}px;` +
    `background:repeating-linear-gradient(90deg,${iron} 0 1px,transparent 1px ${unit * 0.4}px);opacity:.45}` +
    `.dim{position:absolute;bottom:0;left:50%;transform:translateX(-50%);` +
    `font:${unit * 0.22}px 'JetBrains Mono',monospace;letter-spacing:.08em;color:${muted};opacity:.8}</style>` +
    `<div class="frame">${CORNERS.map((c) => `<i class="bracket" style="${c}"></i>`).join('')}` +
    `<div class="ruler"></div><div class="dim">${label}</div></div>`
  );
};
