import { isIos } from './install';

describe('isIos', () => {
  it.each([
    ['an iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1', 0],
    ['an iPad on iPadOS 12', 'Mozilla/5.0 (iPad; CPU OS 12_0 like Mac OS X) Safari/604.1', 5],
    ['an iPad asking for the desktop site', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5],
  ])('is true on %s', (_label, userAgent, maxTouchPoints) => {
    expect(isIos({ userAgent, maxTouchPoints })).toBe(true);
  });

  it.each([
    ['a Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0],
    ['Android', 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/130.0', 5],
  ])('is false on %s', (_label, userAgent, maxTouchPoints) => {
    expect(isIos({ userAgent, maxTouchPoints })).toBe(false);
  });
});
