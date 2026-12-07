const ESC = '\u001B[';
const CTRL_C = '\u0003';

export const SCREEN = {
  enter: `${ESC}?1049h${ESC}?25l`,
  leave: `${ESC}?25h${ESC}?1049l`,
} as const;

// Overwrites in place instead of clearing first, so a redraw never flickers.
export const screenFrame = (lines: readonly string[]) =>
  `${ESC}H${lines.map((line) => `${ESC}K${line}\n`).join('')}${ESC}J`;

export const isQuitKey = (key: string) => key.toLowerCase() === 'q' || key === CTRL_C;
