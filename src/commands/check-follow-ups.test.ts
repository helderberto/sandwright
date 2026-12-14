import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { checkFollowUps, checkIssues } from './check-follow-ups.ts';

describe('checkFollowUps', () => {
  it('looks at the follow-ups on each check, and starts no run', async () => {
    const gh = vi.fn<Exec>(async (args) => (args[0] === 'api' ? 'me' : '[]'));
    vi.spyOn(console, 'log').mockImplementation(() => undefined);

    const started = await checkFollowUps({ gh, labels: DEFAULT_LABEL_NAMES })();

    expect(started).toEqual([]);
    expect(gh.mock.calls.map(([args]) => args[0])).toEqual(['api', 'issue']);
  });
});

describe('checkIssues', () => {
  it('learns from runs on each check, and a failing pass never stops the check', async () => {
    const gh = vi.fn<Exec>(async (args) => (args[0] === 'api' ? 'me' : '[]'));
    const learn = vi.fn(async () => {
      throw new Error('boom');
    });
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await expect(checkIssues({ gh, labels: DEFAULT_LABEL_NAMES, learn })()).resolves.toEqual([]);

    expect(learn).toHaveBeenCalledTimes(1);
  });
});
