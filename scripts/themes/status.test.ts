import { hexToHsl, hueDistance } from './color.ts';
import { pickStatuses, STATUS_NAMES } from './status.ts';
import type { StatusName } from './status.ts';

const by = (picked: ReturnType<typeof pickStatuses>, name: StatusName) =>
  picked.find((entry) => entry.name === name);

const DRACULA = ['#bd93f9', '#f1fa8c', '#50fa7b', '#ffb86c', '#8be9fd', '#ff79c6'];

describe('pickStatuses', () => {
  it('gives every status its own colour', () => {
    const picked = pickStatuses(DRACULA);
    const colours = picked.map((entry) => entry.colour);
    expect(new Set(colours).size).toBe(STATUS_NAMES.length);
  });

  it('takes the theme colour nearest each status hue', () => {
    const picked = pickStatuses(DRACULA);
    expect(by(picked, 'done')).toEqual({ name: 'done', colour: '#50fa7b', synthesized: false });
    expect(by(picked, 'interrupted')?.colour).toBe('#ffb86c');
  });

  it('makes a red when the theme has none', () => {
    const picked = pickStatuses(DRACULA);
    expect(by(picked, 'failed')?.synthesized).toBe(true);
    expect(hueDistance({ a: hexToHsl(by(picked, 'failed')?.colour ?? '').h, b: 5 })).toBeLessThan(
      10,
    );
  });

  it('copes with a theme of one colour', () => {
    const picked = pickStatuses(['#4466aa']);
    expect(new Set(picked.map((entry) => entry.colour)).size).toBe(STATUS_NAMES.length);
  });
});
