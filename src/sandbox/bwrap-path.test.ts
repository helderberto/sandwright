import { findOnPath } from './bwrap-path.ts';

describe('findOnPath', () => {
  const exists = (known: readonly string[]) => (path: string) => known.includes(path);

  it('returns the first PATH folder that holds the binary, as an absolute path', () => {
    expect(
      findOnPath({
        bin: 'bwrap',
        path: '/nope:/opt/bin:/usr/bin',
        exists: exists(['/opt/bin/bwrap', '/usr/bin/bwrap']),
      }),
    ).toBe('/opt/bin/bwrap');
  });

  it('falls back to the bare name so spawn reports a missing binary', () => {
    expect(findOnPath({ bin: 'bwrap', path: '/usr/bin', exists: exists([]) })).toBe('bwrap');
  });
});
