import { isPull, swipeOf } from './gesture';

describe('swipeOf', () => {
  it.each([
    [{ dx: 120, dy: 10 }, 'right'],
    [{ dx: -120, dy: 10 }, 'left'],
    [{ dx: 40, dy: 0 }, null],
    [{ dx: 100, dy: 140 }, null],
  ] as const)('reads %o as %s', (delta, swipe) => {
    expect(swipeOf(delta)).toBe(swipe);
  });
});

describe('isPull', () => {
  it('pulls on a long downward drag from the top', () => {
    expect(isPull({ delta: { dx: 5, dy: 100 }, atTop: true })).toBe(true);
  });

  it.each([
    [{ dx: 5, dy: 100 }, false],
    [{ dx: 5, dy: 30 }, true],
    [{ dx: 150, dy: 100 }, true],
  ] as const)('ignores %o, at the top: %s', (delta, atTop) => {
    expect(isPull({ delta, atTop })).toBe(false);
  });
});
