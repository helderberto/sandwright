import type { RunReport } from '#/summary';
import { greenAfter } from './green-after.ts';

const job = { brief: '/p.md', branch: 'b', issue: null, pull: null };
const RED = { passed: false, failed: { command: 'x', output: 'y' } } as const;
const report = (mainCheck: RunReport['mainCheck']): RunReport => ({
  job,
  outcome: new Error('x'),
  mainCheck,
});

describe('greenAfter', () => {
  it('is green without a check or a way to tell', async () => {
    expect(await greenAfter({ reports: [], landing: {}, job })).toBe(true);
  });

  it('asks about main before the first check', async () => {
    const mainWasGreen = vi.fn(async () => false);

    expect(await greenAfter({ reports: [], landing: { mainWasGreen }, job })).toBe(false);
  });

  it('is red when asking fails', async () => {
    const mainWasGreen = vi.fn(async () => Promise.reject(new Error('down')));

    expect(await greenAfter({ reports: [], landing: { mainWasGreen }, job })).toBe(false);
  });

  it('follows the last check, and a revert makes main green', async () => {
    expect(await greenAfter({ reports: [report(RED)], landing: {}, job })).toBe(false);
    expect(await greenAfter({ reports: [report({ ...RED, revert: 'u' })], landing: {}, job })).toBe(
      true,
    );
  });
});
