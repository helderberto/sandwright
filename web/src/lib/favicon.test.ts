import { faviconHref } from './favicon';

describe('faviconHref', () => {
  it('is an SVG data URL', () => {
    expect(faviconHref(false)).toMatch(/^data:image\/svg\+xml,/);
  });

  it('adds a badge dot only when something needs attention', () => {
    expect(decodeURIComponent(faviconHref(true))).toContain('<circle cx="80"');
    expect(decodeURIComponent(faviconHref(false))).not.toContain('<circle cx="80"');
  });
});
