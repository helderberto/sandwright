import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8');

describe('dashboard fonts', () => {
  it('loads no web fonts', () => {
    expect(css).not.toMatch(/@fontsource|@font-face/);
  });

  it('uses the platform system faces', () => {
    expect(css).toMatch(/--font-sans:\s*-apple-system, BlinkMacSystemFont, 'Segoe UI'/);
    expect(css).toMatch(/--font-display:\s*var\(--font-sans\)/);
    expect(css).toMatch(/--font-mono:\s*ui-monospace, 'SF Mono'/);
  });
});

describe('dashboard layout', () => {
  it('keeps the scrollbar gutter, so a page that grows past the fold does not shift', () => {
    expect(css).toMatch(/scrollbar-gutter:\s*stable/);
  });
});
