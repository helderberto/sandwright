import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { checklistSection, publishFollowUp } from './publish-follow-up.ts';

const PR = 'https://github.com/me/app/pull/9';

describe('checklistSection', () => {
  it('lists each criterion as an unchecked box, inert and masked', () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');

    const text = checklistSection({
      criteria: ['Run it on a Mac', `Ping @octocat with ${token}`],
      secrets: [],
    });

    expect(text).toContain('- [ ] Run it on a Mac');
    expect(text).not.toContain(token);
    expect(text).not.toContain('@octocat');
  });
});

describe('publishFollowUp', () => {
  it('opens a hitl issue with the checklist, linked to the pull request and the original issue', async () => {
    const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/issues/12\n');

    const url = await publishFollowUp({
      gh,
      run: {
        issue: { number: 670, title: 'Sort' },
        pr: PR,
        runId: 'sandwright-670-s1',
        criteria: ['Run it on a Mac'],
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
      },
    });

    expect(url).toBe('https://github.com/me/app/issues/12');
    const args = gh.mock.calls[0]?.[0] ?? [];
    expect(args.slice(0, 2)).toEqual(['issue', 'create']);
    expect(args[args.indexOf('--label') + 1]).toBe('hitl');
    expect(args[args.indexOf('--title') + 1]).toBe('Check by hand: Sort (#670)');
    const body = args[args.indexOf('--body') + 1] ?? '';
    expect(body).toContain('- [ ] Run it on a Mac');
    expect(body).toContain(`Pull request: ${PR}`);
    expect(body).toContain('Original issue: #670');
    expect(body).toContain('<!-- sandwright:follow-up:sandwright-670-s1 -->');
  });
});
