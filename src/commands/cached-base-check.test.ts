import * as sharedPreflight from './shared-preflight.ts';
import type { PreflightResult } from './preflight.ts';
import { cachedBaseCheck } from './cached-base-check.ts';

const job = { repo: '/w/r', checks: ['pnpm lint', 'pnpm test', 'pnpm build'] };

const stored = (result: PreflightResult | null) => {
  vi.spyOn(sharedPreflight, 'cachedPreflight').mockResolvedValue(result);
  return cachedBaseCheck({ dir: '/pf', job });
};

const failedAt = (command: string): PreflightResult => ({
  passed: false,
  failure: { command, output: '' },
  logPath: '/l',
});

describe('cachedBaseCheck', () => {
  it('is false when the preflight passed every check on that sha', async () => {
    expect(await stored({ passed: true })({ sha: 'abc', command: 'pnpm test' })).toBe(false);
  });

  it('is true for the check the preflight failed on', async () => {
    expect(await stored(failedAt('pnpm test'))({ sha: 'abc', command: 'pnpm test' })).toBe(true);
  });

  it('is false for a check that runs before the one that failed', async () => {
    expect(await stored(failedAt('pnpm test'))({ sha: 'abc', command: 'pnpm lint' })).toBe(false);
  });

  it('is null for a check that runs after the one that failed', async () => {
    expect(await stored(failedAt('pnpm test'))({ sha: 'abc', command: 'pnpm build' })).toBeNull();
  });

  it('is null with no stored result, or an aborted one', async () => {
    expect(await stored(null)({ sha: 'abc', command: 'pnpm test' })).toBeNull();
    expect(
      await stored({ passed: false, aborted: true })({ sha: 'abc', command: 'pnpm test' }),
    ).toBeNull();
  });

  it('is null for a command that is not one of the checks', async () => {
    expect(await stored({ passed: true })({ sha: 'abc', command: 'pnpm other' })).toBeNull();
  });
});
