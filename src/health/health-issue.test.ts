import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { openHealthIssue } from './health-issue.ts';

describe('openHealthIssue', () => {
  it('makes and uses the label the repo maps for health', async () => {
    const gh = vi.fn<Exec>(async (args) =>
      args[0] === 'issue' ? 'https://github.com/me/app/issues/9\n' : '',
    );

    const number = await openHealthIssue({
      gh,
      streak: { cause: 'timeout', runs: [] },
      repo: '/me/app',
      labels: { ...DEFAULT_LABEL_NAMES, health: 'ops' },
    });

    expect(number).toBe(9);
    const calls = gh.mock.calls.map(([args]) => args);
    expect(calls[0]?.slice(0, 4)).toEqual(['label', 'create', 'ops', '--force']);
    expect(calls[1]).toEqual(expect.arrayContaining(['--label', 'ops']));
  });
});
