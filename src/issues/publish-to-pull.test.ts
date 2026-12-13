import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { publishToPull } from './publish-to-pull.ts';

const pull = {
  number: 686,
  url: 'https://github.com/me/app/pull/686',
  branch: 'sandwright/670-sort-s1',
};

describe('publishToPull', () => {
  it('pushes to the same branch and comments with what changed, opening no new pull request', async () => {
    const calls: string[] = [];
    const git = vi.fn(async (args: readonly string[]) => {
      calls.push(`git ${args.join(' ')}`);
      return args[0] === 'log' ? 'fix: sort nulls last (#670)\nMerge origin/main\n' : '';
    });
    const gh = vi.fn(async (args: readonly string[]) => {
      calls.push(`gh ${args.join(' ')}`);
      return '';
    });

    const url = await publishToPull({
      tools: { gh, git },
      run: {
        pull,
        issue: { number: 670, title: 'Sort' },
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        reviews: [],
      },
    });

    expect(url).toBe('https://github.com/me/app/pull/686');
    expect(calls).toEqual([
      'git ls-tree -r --name-only sandwright/670-sort-s1 -- .sandwright/handoff.md',
      'git diff --no-ext-diff --no-textconv --name-only --no-renames HEAD...sandwright/670-sort-s1',
      'git show HEAD:package.json',
      'git show HEAD:.sandwright/config.json',
      'git diff --no-ext-diff --no-textconv --unified=0 HEAD...sandwright/670-sort-s1',
      'git log --format=%s origin/sandwright/670-sort-s1..sandwright/670-sort-s1',
      'git push origin sandwright/670-sort-s1',
      'gh pr comment 686 --body sandwright picked this up again and pushed 2 commits:\n\n- fix: sort nulls last (#670)\n- Merge origin/main',
      'gh issue edit 670 --remove-label agent-ready',
    ]);
  });

  it('lists each review round in its comment', async () => {
    const gh = vi.fn<Exec>(async () => '');

    await publishToPull({
      tools: { gh, git: vi.fn(async () => '') },
      run: {
        pull,
        issue: { number: 670, title: 'Sort' },
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        reviews: [{ verdict: 'approve', findings: [] }],
      },
    });

    expect(gh.mock.calls[0]?.[0].at(-1)).toContain('Round 1: approve');
  });

  it('never pushes a branch that changes .github/', async () => {
    const git = vi.fn(async (args: readonly string[]) =>
      args[0] === 'diff' ? '.github/workflows/ci.yml\n' : '',
    );
    const gh = vi.fn(async () => '');

    await expect(
      publishToPull({
        tools: { gh, git },
        run: {
          pull,
          issue: { number: 670, title: 'Sort' },
          secrets: [],
          labels: DEFAULT_LABEL_NAMES,
          reviews: [],
        },
      }),
    ).rejects.toThrow(
      'it changes .github/workflows/ci.yml: review the branch, then push it yourself',
    );
    expect(gh).not.toHaveBeenCalled();
  });
});

describe('publishToPull with a mapped ready label', () => {
  it('takes the mapped label off the issue', async () => {
    const gh = vi.fn<Exec>(async () => '');

    await publishToPull({
      tools: { gh, git: vi.fn<Exec>(async () => '') },
      run: {
        pull,
        issue: { number: 670, title: 'Sort' },
        secrets: [],
        labels: { ...DEFAULT_LABEL_NAMES, ready: 'ai' },
        reviews: [],
      },
    });

    expect(gh).toHaveBeenCalledWith(['issue', 'edit', '670', '--remove-label', 'ai']);
  });

  describe('a branch that carries the handoff note', () => {
    const NOTE = '.sandwright/handoff.md';
    const run = {
      pull,
      issue: { number: 670, title: 'Sort' },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      reviews: [],
    };

    it('drops the note in its own commit before it pushes', async () => {
      const git = vi.fn(async (args: readonly string[]) =>
        args[0] === 'ls-tree' ? `${NOTE}\n` : '',
      );

      await publishToPull({ tools: { gh: vi.fn(async () => ''), git }, run });

      const steps = git.mock.calls.map(([args]) => args.slice(0, 2).join(' '));
      expect(steps.indexOf(`update-ref refs/heads/${pull.branch}`)).toBeGreaterThan(-1);
      expect(steps.indexOf(`update-ref refs/heads/${pull.branch}`)).toBeLessThan(
        steps.indexOf('push origin'),
      );
    });

    it('holds the branch, naming the note, when dropping it fails', async () => {
      const git = vi.fn(async (args: readonly string[]) => {
        if (args[0] === 'ls-tree') {
          return `${NOTE}\n`;
        }
        if (args[0] === 'worktree' && args[1] === 'add') {
          throw new Error('fatal: cannot add');
        }
        return '';
      });
      const gh = vi.fn(async () => '');

      await expect(publishToPull({ tools: { gh, git }, run })).rejects.toThrow(
        `it carries ${NOTE} and dropping it failed: review the branch, then push it yourself`,
      );
      expect(git.mock.calls.some(([args]) => args[0] === 'push')).toBe(false);
      expect(gh).not.toHaveBeenCalled();
    });
  });
});
