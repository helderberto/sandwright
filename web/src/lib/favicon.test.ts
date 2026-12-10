import { faviconHref } from './favicon';

describe('faviconHref', () => {
  it('is an SVG data URL', () => {
    expect(faviconHref(false)).toMatch(/^data:image\/svg\+xml,/);
  });

  it('adds a badge dot only when something needs attention', () => {
    expect(decodeURIComponent(faviconHref(true))).toContain('<circle cx="80"');
    expect(decodeURIComponent(faviconHref(false))).not.toContain('<circle cx="80"');
  });

  it('paints the dot in the failed colour, not the accent', () => {
    const svg = decodeURIComponent(faviconHref(true));

    expect(svg).toContain('<circle cx="80" cy="20" r="18" fill="#B3261E"');
  });
});
