import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { publishRun } from './publish-run.ts';

describe('publishRun, held for a person', () => {
  it('opens a draft with the checklist that leaves the issue open when held for a person', async () => {
    const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/pull/9');

    await publishRun({
      tools: { gh, git: vi.fn(async () => '') },
      run: {
        branch: 'b',
        issue: { number: 1, title: 'T' },
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        pullRequest: DEFAULT_SETTINGS.pullRequest,
        draft: false,
        reviews: [],
        held: ['Run it on a Mac'],
      },
    });

    const args = gh.mock.calls[0]?.[0] ?? [];
    expect(args).toContain('--draft');
    const body = args[args.indexOf('--body') + 1] ?? '';
    expect(body).toContain('- [ ] Run it on a Mac');
    expect(body).toContain('Refs #1');
    expect(body).not.toContain('Closes');
  });
});
