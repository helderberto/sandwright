import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHostGit } from '#/exec';
import { gitEnv, it } from '#/test-support';
import { planJobs } from './plan-jobs.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};
const BRANCH = 'sandwright/670-sort-s1';

const plan = {
  repo: '/w/repo',
  briefs: [],
  maxIterations: 4,
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  budgetMs: null,
  parallel: 1,
  merge: false,
  review: false,
  reviewModel: null,
  failFirst: null,
  labels: DEFAULT_LABEL_NAMES,
  settings: DEFAULT_SETTINGS,
  setup: [],
  beforeRun: [],
  afterRun: [],
  checks: [],
  copyToWorktree: [],
  env: {},
  sandbox: 'sandwright',
} as const;
const paths = {
  skillsDir: null,
  claudeHome: '/h',
  logsDir: '/logs',
  toolchain: { env: {}, mounts: [] },
};

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: gitEnv(AUTHOR) });

const commitFile = ({ repo, file, text }: { repo: string; file: string; text: string }) => {
  writeFileSync(join(repo, file), text);
  git(repo, ['add', file]);
  git(repo, ['commit', '-q', '-m', text]);
};

// The host's clone, made before the pull request's branch and main both changed sort.ts.
// The upstream commits itself, since a sandbox may refuse git push.
const hostBehindUpstream = (tempDir: string) => {
  const upstream = join(tempDir, 'upstream');
  const host = join(tempDir, 'host');
  mkdirSync(upstream);
  git(upstream, ['init', '-q', '-b', 'main']);
  commitFile({ repo: upstream, file: 'sort.ts', text: 'start\n' });
  git(tempDir, ['clone', '-q', upstream, host]);
  git(upstream, ['checkout', '-q', '-b', BRANCH]);
  commitFile({ repo: upstream, file: 'sort.ts', text: 'from the pull request\n' });
  git(upstream, ['checkout', '-q', 'main']);
  commitFile({ repo: upstream, file: 'sort.ts', text: 'from main\n' });
  return { host, mainSha: git(upstream, ['rev-parse', 'main']) };
};

const gh = vi.fn(async (args: readonly string[]) => {
  const command = args.slice(0, 2).join(' ');
  if (command === 'pr view') {
    return JSON.stringify(
      args[4]?.startsWith('number')
        ? {
            number: 686,
            url: 'https://github.com/me/app/pull/686',
            headRefName: BRANCH,
            state: 'OPEN',
            isDraft: false,
            isCrossRepository: false,
            closingIssuesReferences: [{ number: 670 }],
          }
        : { baseRefName: 'main', commits: [], files: [], statusCheckRollup: [], reviews: [] },
    );
  }
  if (command === 'api graphql') {
    return JSON.stringify({
      data: { repository: { pullRequest: { reviewThreads: { nodes: [] } } } },
    });
  }
  return JSON.stringify({ number: 670, title: 'Sort', body: 'Do it', labels: [], parent: null });
});

describe('planJobs adopting a pull request behind main', () => {
  beforeEach(() => {
    for (const [key, value] of Object.entries(AUTHOR)) {
      vi.stubEnv(key, value);
    }
  });

  it('names the conflicting files, and gives the run a worktree with the current main', async ({
    tempDir,
  }) => {
    const { host, mainSha } = hostBehindUpstream(tempDir);

    const [job] = await planJobs({
      issues: null,
      pulls: [686],
      plan: { ...plan, repo: host },
      stamp: 's1',
      paths,
      gh,
      git: createHostGit(host),
    });

    expect(job?.promptArgs.PULL).toContain(
      '### Merge conflicts\n\nMerging origin/main into it conflicts in:\n\n- sort.ts',
    );
    expect(job?.promptArgs.PULL).toContain('It is 1 commits behind origin/main.');
    const worktree = join(tempDir, 'worktree');
    git(host, ['worktree', 'add', '-q', worktree, BRANCH]);
    expect(git(worktree, ['rev-parse', 'origin/main'])).toBe(mainSha);
  });

  describe('with the branch in a leftover worktree', () => {
    // An ended run's worktree, holding an untracked build folder, while the remote moved on.
    const leftoverBehind = (tempDir: string) => {
      const { host } = hostBehindUpstream(tempDir);
      const upstream = join(tempDir, 'upstream');
      const worktree = join(host, '.sandcastle', 'worktrees', 'sandwright-670-sort-s1');
      git(host, ['fetch', '-q', 'origin', `${BRANCH}:${BRANCH}`]);
      git(host, ['worktree', 'add', '-q', worktree, BRANCH]);
      mkdirSync(join(worktree, '.build'));
      writeFileSync(join(worktree, '.build', 'out.js'), 'built\n');
      git(upstream, ['checkout', '-q', BRANCH]);
      commitFile({ repo: upstream, file: 'notes.md', text: 'pushed by a person\n' });
      return { host, worktree, remoteSha: git(upstream, ['rev-parse', BRANCH]) };
    };

    const adopt = (host: string) =>
      planJobs({
        issues: null,
        pulls: [686],
        plan: { ...plan, repo: host },
        stamp: 's2',
        paths,
        gh,
        git: createHostGit(host),
      });

    it('reuses a clean one, caught up to the remote, keeping its untracked files', async ({
      tempDir,
    }) => {
      const { host, worktree, remoteSha } = leftoverBehind(tempDir);

      const [job] = await adopt(host);

      expect(job?.branch).toBe(BRANCH);
      expect(git(worktree, ['rev-parse', 'HEAD'])).toBe(remoteSha);
      expect(existsSync(join(worktree, '.build', 'out.js'))).toBe(true);
    });

    it('keeps one with uncommitted changes, and names it', async ({ tempDir }) => {
      const { host, worktree } = leftoverBehind(tempDir);
      writeFileSync(join(worktree, 'sort.ts'), 'half done\n');

      await expect(adopt(host)).rejects.toThrow(
        `sits in the leftover worktree ${worktree}, which holds 1 uncommitted change.`,
      );
      expect(git(worktree, ['status', '--porcelain', '--untracked-files=no'])).toBe(' M sort.ts\n');
    });
  });
});
