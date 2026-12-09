import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { openFlakyIssue } from './flaky-issue.ts';

describe('openFlakyIssue', () => {
  it('makes and uses the label the repo maps for flaky', async () => {
    const gh = vi.fn<Exec>(async (args) =>
      args[1] === 'create' && args[0] === 'issue' ? 'https://github.com/me/app/issues/5\n' : '',
    );

    const number = await openFlakyIssue({
      gh,
      file: 'a.test.ts',
      sightings: [],
      repo: '/me/app',
      labels: { ...DEFAULT_LABEL_NAMES, flaky: 'unstable' },
    });

    expect(number).toBe(5);
    const calls = gh.mock.calls.map(([args]) => args);
    expect(calls[0]?.slice(0, 4)).toEqual(['label', 'create', 'unstable', '--force']);
    expect(calls[1]).toEqual(expect.arrayContaining(['--label', 'unstable']));
  });
});
