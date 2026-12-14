import * as onBase from './check-on-base.ts';
import { failsOnBase } from './fails-on-base.ts';

const failure = { command: 'pnpm test', exitCode: 1, output: 'FAIL' };

const make = (known?: (input: { sha: string; command: string }) => Promise<boolean | null>) =>
  failsOnBase({
    exec: async () => ({ exitCode: 0, stdout: '', stderr: '' }),
    log: async () => {},
    base: 'abc123',
    ...(known === undefined ? {} : { known }),
  });

describe('failsOnBase', () => {
  it('trusts the stored preflight result for the base sha', async () => {
    const run = vi.spyOn(onBase, 'checkOnBase');
    const known = vi.fn(async () => true);

    expect(await make(known)(failure)).toBe(true);

    expect(known).toHaveBeenCalledWith({ sha: 'abc123', command: 'pnpm test' });
    expect(run).not.toHaveBeenCalled();
  });

  it('runs the check on the base commit when the preflight has no answer', async () => {
    const run = vi.spyOn(onBase, 'checkOnBase').mockResolvedValue(true);

    expect(await make(async () => null)(failure)).toBe(true);
    expect(run).toHaveBeenCalledOnce();
  });

  it('runs the check on the base commit when nothing stores preflight results', async () => {
    const run = vi.spyOn(onBase, 'checkOnBase').mockResolvedValue(false);

    expect(await make()(failure)).toBe(false);
    expect(run).toHaveBeenCalledOnce();
  });

  it('runs a command once, however often it fails', async () => {
    const run = vi.spyOn(onBase, 'checkOnBase').mockResolvedValue(false);
    const check = make();

    await check(failure);
    await check(failure);

    expect(run).toHaveBeenCalledOnce();
  });
});
