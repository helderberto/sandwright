import { themesDoc } from './docs.ts';
import type { Entry } from './build.ts';

const entries: readonly Entry[] = [
  {
    id: 'vesper',
    name: 'Vesper',
    sources: ['https://example.test/vesper'],
    dark: [],
    adjustments: [
      { mode: 'dark', token: 'muted-foreground', from: '#666666', to: '#8a8a8a', why: 'too dim' },
    ],
  },
];

describe('themesDoc', () => {
  it('lists each theme with its source', () => {
    expect(themesDoc(entries)).toContain('[Vesper](https://example.test/vesper)');
  });

  it('records each adjusted colour and why', () => {
    expect(themesDoc(entries)).toContain(
      '| muted-foreground | dark | #666666 | #8a8a8a | too dim |',
    );
  });

  it('says a single-variant theme pins its mode', () => {
    expect(themesDoc(entries)).toContain('Dark only');
  });
});
