import { parseWait } from './parse-wait.ts';

describe('parseWait', () => {
  it('accepts a wait for the batch or machine limit', () => {
    expect(parseWait({ reason: 'parallel', limit: 3 })).toEqual({ reason: 'parallel', limit: 3 });
    expect(parseWait({ reason: 'machine', limit: 2, extra: 1 })).toEqual({
      reason: 'machine',
      limit: 2,
    });
  });

  it('accepts a wait for an area, with the issue holding it', () => {
    expect(parseWait({ reason: 'area', area: 'dashboard', holder: 119 })).toEqual({
      reason: 'area',
      area: 'dashboard',
      holder: 119,
    });
  });

  it('accepts a wait for an open pull request holding an area', () => {
    expect(parseWait({ reason: 'pull', area: 'dashboard', pull: 1010 })).toEqual({
      reason: 'pull',
      area: 'dashboard',
      pull: 1010,
    });
    expect(parseWait({ reason: 'pull', area: 'dashboard' })).toBeNull();
  });

  it('accepts a wait for the preflight', () => {
    expect(parseWait({ reason: 'preflight', extra: 1 })).toEqual({ reason: 'preflight' });
  });

  it('refuses a wait missing its fields or with an unknown reason', () => {
    expect(parseWait({ reason: 'area', area: 'dashboard' })).toBeNull();
    expect(parseWait({ reason: 'parallel' })).toBeNull();
    expect(parseWait({ reason: 'later', limit: 1 })).toBeNull();
    expect(parseWait(null)).toBeNull();
  });
});
