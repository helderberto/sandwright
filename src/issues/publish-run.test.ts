import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { publishRun } from './publish-run.ts';

describe('publishRun', () => {
  it('pushes the branch, opens a draft PR that closes the issue, and takes the issue off the ready list', async () => {
    const calls: string[] = [];
    const git = vi.fn(async (args: readonly string[]) => {
      calls.push(`git ${args.join(' ')}`);
      return '';
    });
    const gh = vi.fn(async (args: readonly string[]) => {
      calls.push(`gh ${args.join(' ')}`);
      return args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '';
    });

    const url = await publishRun({
      tools: { gh, git },
      run: {
        branch: 'sandwright/670-sort-s1',
        issue: { number: 670, title: 'Sort' },
        secrets: ['tok-123456789'],
        labels: DEFAULT_LABEL_NAMES,
        draft: true,
        reviews: [],
      },
    });

    expect(url).toBe('https://github.com/me/app/pull/9');
    expect(calls).toEqual([
      'git diff --no-ext-diff --no-textconv --name-only HEAD...sandwright/670-sort-s1',
      'git show HEAD:package.json',
      'git show HEAD:.sandwright/config.json',
      'git diff --no-ext-diff --no-textconv --unified=0 HEAD...sandwright/670-sort-s1',
      'git push origin sandwright/670-sort-s1',
      'gh pr create --draft --head sandwright/670-sort-s1 --title Sort (#670) --body Closes #670\n\nBuilt by sandwright.',
      'gh issue edit 670 --remove-label agent-ready',
    ]);
  });

  it('opens the pull request ready for review when it is to be merged', async () => {
    const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/pull/9');

    await publishRun({
      tools: { gh, git: vi.fn(async () => '') },
      run: {
        branch: 'b',
        issue: { number: 1, title: 'T' },
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        draft: false,
        reviews: [],
      },
    });

    expect(gh.mock.calls[0]?.[0]).toEqual([
      'pr',
      'create',
      '--head',
      'b',
      '--title',
      'T (#1)',
      '--body',
      'Closes #1\n\nBuilt by sandwright.',
    ]);
  });

  it("lists each review round in the pull request's body", async () => {
    const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/pull/9');

    await publishRun({
      tools: { gh, git: vi.fn(async () => '') },
      run: {
        branch: 'b',
        issue: { number: 1, title: 'T' },
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        draft: false,
        reviews: [
          { verdict: 'changes', findings: [{ file: 'a.ts', line: 2, problem: 'Off by one' }] },
          { verdict: 'approve', findings: [] },
        ],
      },
    });

    const body = gh.mock.calls[0]?.[0].at(-1) ?? '';
    expect(body).toContain('Round 1: changes');
    expect(body).toContain('a.ts:2: Off by one');
    expect(body).toContain('Round 2: approve');
    expect(body.endsWith('Built by sandwright.')).toBe(true);
  });

  it("says in the pull request's body whether the new tests fail without the change", async () => {
    const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/pull/9');

    await publishRun({
      tools: { gh, git: vi.fn(async () => '') },
      run: {
        branch: 'b',
        issue: { number: 1, title: 'T' },
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        draft: false,
        reviews: [],
        failFirst: { failed: 3, total: 4 },
      },
    });

    expect(gh.mock.calls[0]?.[0].at(-1)).toContain(
      '## Checks\n\nNew tests fail without the change: yes (3 of 4 failed on the default branch)',
    );
  });

  it('names the flaky tests a check failed on, which the run went past', async () => {
    const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/pull/9');

    await publishRun({
      tools: { gh, git: vi.fn(async () => '') },
      run: {
        branch: 'b',
        issue: { number: 1, title: 'T' },
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        draft: false,
        reviews: [],
        flaky: [
          { file: 'src/a.test.ts', how: 'passed alone' },
          { file: 'src/b.test.ts', how: 'failed on the base commit' },
        ],
      },
    });

    const body = gh.mock.calls[0]?.[0].at(-1);
    expect(body).toContain(
      '## Checks\n\nFlaky tests the branch did not touch, which failed a check and were rerun: `src/a.test.ts` (passed alone), `src/b.test.ts` (failed on the base commit)',
    );
  });

  it.each(['.github/workflows/ci.yml', '.github/actions/setup/action.yml'])(
    'never pushes a branch that changes %s, which could run with the repo secrets',
    async (file) => {
      const git = vi.fn(async (args: readonly string[]) =>
        args[0] === 'diff' ? `src/a.ts\n${file}\n` : '',
      );
      const gh = vi.fn(async () => '');

      await expect(
        publishRun({
          tools: { gh, git },
          run: {
            branch: 'sandwright/670-sort-s1',
            issue: { number: 670, title: 'Sort' },
            secrets: ['tok-123456789'],
            labels: DEFAULT_LABEL_NAMES,
            draft: true,
            reviews: [],
          },
        }),
      ).rejects.toThrow(`it changes ${file}: review the branch, then push it yourself`);
      expect(git).toHaveBeenCalledTimes(1);
      expect(gh).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['a token value the sandbox had', '+const key = "tok-123456789";'],
    ['a token-shaped string', '+GH=ghp_abcdefghijklmnop'],
  ])('never pushes a branch that adds %s', async (_, added) => {
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[1] === '--name-only') {
        return 'src/config.ts\n';
      }
      return `diff --git a/src/config.ts b/src/config.ts\n+++ b/src/config.ts\n@@ -1 +1 @@\n${added}\n`;
    });
    const gh = vi.fn(async () => '');

    const publishing = publishRun({
      tools: { gh, git },
      run: {
        branch: 'sandwright/670-sort-s1',
        issue: { number: 670, title: 'Sort' },
        secrets: ['tok-123456789'],
        labels: DEFAULT_LABEL_NAMES,
        draft: true,
        reviews: [],
      },
    });

    await expect(publishing).rejects.toThrow(
      'it adds what looks like a secret to src/config.ts: review the branch, then push it yourself',
    );
    await expect(publishing).rejects.not.toThrow('tok-123456789');
    expect(git.mock.calls.some(([args]) => args[0] === 'push')).toBe(false);
    expect(gh).not.toHaveBeenCalled();
  });

  it('pushes a branch whose removed lines held a secret', async () => {
    const git = vi.fn(async (args: readonly string[]) =>
      args[1] === '--unified=0' ? '+++ b/a.ts\n-old ghp_abcdefghijklmnop\n+new\n' : '',
    );
    const gh = vi.fn(async () => 'https://github.com/me/app/pull/9');

    await expect(
      publishRun({
        tools: { gh, git },
        run: {
          branch: 'b',
          issue: { number: 1, title: 'T' },
          secrets: [],
          labels: DEFAULT_LABEL_NAMES,
          draft: true,
          reviews: [],
        },
      }),
    ).resolves.toBe('https://github.com/me/app/pull/9');
  });
});
