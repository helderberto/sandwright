import type { Job } from '#/shared';
import { mainGreenFor } from './main-green.ts';

const job = { branch: 'sandwright/sort-1', issue: { number: 7, title: 'Sort' } } as Job;
const FAILURE = { command: 'npm test', output: 'FAIL' };

describe('mainGreenFor', () => {
  it('reverts the run through its record and reopens its issue when main turns red', async () => {
    const revert = vi.fn<(runId: string) => Promise<string>>(
      async () => 'https://github.com/o/r/pull/9',
    );
    const gh = vi.fn<(args: readonly string[]) => Promise<string>>(async () => '');

    const result = await mainGreenFor({
      checkMain: async () => FAILURE,
      revert,
      gh,
      secrets: [],
    })({ runId: 'r1', job, wasGreen: true });

    expect(result).toMatchObject({ passed: false, revert: 'https://github.com/o/r/pull/9' });
    expect(revert).toHaveBeenCalledWith('r1');
    expect(gh.mock.calls[0]?.[0].slice(0, 3)).toEqual(['issue', 'reopen', '7']);
  });

  it('leaves everything alone when main passes', async () => {
    const revert = vi.fn<(runId: string) => Promise<string>>(async () => '');
    const gh = vi.fn<(args: readonly string[]) => Promise<string>>(async () => '');

    const result = await mainGreenFor({ checkMain: async () => null, revert, gh, secrets: [] })({
      runId: 'r1',
      job,
      wasGreen: true,
    });

    expect(result).toEqual({ passed: true });
    expect(revert).not.toHaveBeenCalled();
    expect(gh).not.toHaveBeenCalled();
  });
});
