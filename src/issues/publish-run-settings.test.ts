import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { publishRun } from './publish-run.ts';

describe('pull request settings', () => {
  const open = async ({
    pullRequest,
    issue = { number: 1, title: 'T' },
    draft = false,
  }: {
    pullRequest: Partial<(typeof DEFAULT_SETTINGS)['pullRequest']>;
    issue?: { number: number; title: string; refactor?: boolean };
    draft?: boolean;
  }) => {
    const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/pull/9');
    await publishRun({
      tools: { gh, git: vi.fn(async () => '') },
      run: {
        branch: 'b',
        issue,
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        pullRequest: { ...DEFAULT_SETTINGS.pullRequest, ...pullRequest },
        draft,
        reviews: [],
      },
    });
    return gh.mock.calls[0]?.[0] ?? [];
  };

  it('adds each label to the pull request', async () => {
    const args = await open({ pullRequest: { labels: ['bot', 'ai'] } });

    expect(args).toEqual(expect.arrayContaining(['--label', 'bot', '--label', 'ai']));
  });

  it('opens a draft when the setting says so, though the run would merge', async () => {
    expect(await open({ pullRequest: { draft: true } })).toContain('--draft');
  });

  it('fills a title template with the type, the title and the issue number', async () => {
    const args = await open({
      pullRequest: { title: '{type}: {title} (#{issue})' },
      issue: { number: 7, title: 'Sort' },
    });

    expect(args[args.indexOf('--title') + 1]).toBe('feat: Sort (#7)');
  });

  it('types a refactor issue as refactor', async () => {
    const args = await open({
      pullRequest: { title: '{type}: {title}' },
      issue: { number: 7, title: 'Tidy', refactor: true },
    });

    expect(args[args.indexOf('--title') + 1]).toBe('refactor: Tidy');
  });
});
