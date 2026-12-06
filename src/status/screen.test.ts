import { isQuitKey, screenFrame, SCREEN } from './screen.ts';

describe('screenFrame', () => {
  it('moves home, writes each line cleared to its end, and clears below', () => {
    expect(screenFrame(['a', 'b'])).toBe('\u001B[H\u001B[Ka\n\u001B[Kb\n\u001B[J');
  });

  it('enters and leaves an alternate screen with the cursor hidden', () => {
    expect(SCREEN.enter).toBe('\u001B[?1049h\u001B[?25l');
    expect(SCREEN.leave).toBe('\u001B[?25h\u001B[?1049l');
  });
});

describe('isQuitKey', () => {
  it.each([
    ['q', true],
    ['Q', true],
    ['\u0003', true],
    ['x', false],
  ])('treats %j as quit: %s', (key, quits) => {
    expect(isQuitKey(key)).toBe(quits);
  });
});
