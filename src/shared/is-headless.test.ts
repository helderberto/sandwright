import { isHeadless } from './is-headless.ts';

describe('isHeadless', () => {
  it('is true on Linux with no display', () => {
    expect(isHeadless({ platform: 'linux', env: {} })).toBe(true);
  });

  it('is false on Linux with an X11 or Wayland display', () => {
    expect(isHeadless({ platform: 'linux', env: { DISPLAY: ':0' } })).toBe(false);
    expect(isHeadless({ platform: 'linux', env: { WAYLAND_DISPLAY: 'wayland-0' } })).toBe(false);
  });

  it('is false on macOS, which has a desktop session', () => {
    expect(isHeadless({ platform: 'darwin', env: {} })).toBe(false);
  });
});
