import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { failFollowUp } from './fail-follow-up.ts';

const follow = {
  number: 12,
  title: 'Check by hand: Sort (#670)',
  url: 'https://github.com/me/app/issues/12',
  body: [
    '## Criteria only a person can check',
    '- [ ] Run it on a Mac',
    '<!-- sandwright:follow-up:run-1 -->',
    'Built by sandwright.',
  ].join('\n\n'),
  comments: [],
};

const setup = () =>
  vi.fn<Exec>(async (args) => {
    if (args[1] === 'list') {
      return JSON.stringify([follow]);
    }
    return args[1] === 'create' ? 'https://github.com/me/app/issues/20\n' : '';
  });

describe('failFollowUp', () => {
  it("opens the fix issue for the run's follow-up and links it back", async () => {
    const gh = setup();

    const url = await failFollowUp({
      gh,
      run: { runId: 'run-1', note: 'Safari flips it', labels: DEFAULT_LABEL_NAMES },
    });

    expect(url).toBe('https://github.com/me/app/issues/20');
    const create = gh.mock.calls.map(([args]) => args).find((args) => args[1] === 'create');
    expect(create?.[create.indexOf('--body') + 1]).toContain('Safari flips it');
    const reply = gh.mock.calls.map(([args]) => args).find((args) => args[1] === 'comment');
    expect(reply?.at(-1)).toContain('issues/20');
  });

  it('refuses a run with no open follow-up', async () => {
    await expect(
      failFollowUp({
        gh: setup(),
        run: { runId: 'run-9', note: '', labels: DEFAULT_LABEL_NAMES },
      }),
    ).rejects.toThrow('run-9 has no open follow-up');
  });
});
