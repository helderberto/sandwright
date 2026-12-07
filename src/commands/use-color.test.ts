import { useColor } from './use-color.ts';

describe('useColor', () => {
  it('colours a terminal', () => {
    expect(useColor({ isTTY: true, env: {} })).toBe(true);
  });

  it('gives plain text to a pipe', () => {
    expect(useColor({ isTTY: false, env: {} })).toBe(false);
    expect(useColor({ isTTY: undefined, env: {} })).toBe(false);
  });

  it('gives plain text with NO_COLOR set', () => {
    expect(useColor({ isTTY: true, env: { NO_COLOR: '1' } })).toBe(false);
  });

  it('ignores an empty NO_COLOR, as the convention says', () => {
    expect(useColor({ isTTY: true, env: { NO_COLOR: '' } })).toBe(true);
  });
});
