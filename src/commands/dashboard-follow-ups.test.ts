import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { followUpsOf, openFixFor } from './dashboard-follow-ups.ts';

const follow = {
  number: 12,
  title: 'Check',
  url: 'https://github.com/me/app/issues/12',
  body: '## Criteria only a person can check\n\n- [ ] a\n\n<!-- sandwright:follow-up:run-1 -->\n\nBuilt by sandwright.',
  comments: [{ id: 'C1', author: { login: 'me' }, body: 'hi' }],
};

const deps = (gh: Exec) => ({
  repos: async () => ['/a', '/b'],
  gh: () => gh,
  labels: async () => DEFAULT_LABEL_NAMES,
});

describe('followUpsOf', () => {
  it('lists each repo follow-ups with their repo, leaving out the comments', async () => {
    const gh = vi.fn<Exec>(async () => JSON.stringify([follow]));

    const found = await followUpsOf(deps(gh));

    expect(found.map(({ repo }) => repo)).toEqual(['/a', '/b']);
    expect(found[0]).toEqual({
      repo: '/a',
      number: 12,
      title: 'Check',
      url: 'https://github.com/me/app/issues/12',
      runId: 'run-1',
      criteria: [{ text: 'a', done: false }],
    });
  });

  it('skips a repo whose gh fails, and keeps the others', async () => {
    const gh = vi.fn<Exec>(async () => JSON.stringify([follow]));
    const flaky = {
      ...deps(gh),
      gh: (repo: string) =>
        repo === '/a' ? vi.fn<Exec>().mockRejectedValue(new Error('no gh')) : gh,
    };

    const found = await followUpsOf(flaky);

    expect(found.map(({ repo }) => repo)).toEqual(['/b']);
  });
});

describe('openFixFor', () => {
  it('opens the fix issue in the run repo', async () => {
    const gh = vi.fn<Exec>(async (args) =>
      args[1] === 'list' ? JSON.stringify([follow]) : 'https://github.com/me/app/issues/20',
    );

    const url = await openFixFor(deps(gh))({ id: 'run-1', repo: '/a' }, 'broken');

    expect(url).toBe('https://github.com/me/app/issues/20');
  });
});
